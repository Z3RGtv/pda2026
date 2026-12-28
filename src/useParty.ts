import { useEffect, useRef, useState } from 'react'
import { emptyBoard, simulate, type Board, type Command } from './model'
import { login, RemoteError, send } from './remote'
import { saveSession, session } from './storage'
import { watchBoard } from './realtime'

export function useParty() {
  const [board, setBoard] = useState<Board>(emptyBoard)
  const [token, setToken] = useState(session)
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const [notice, setNotice] = useState('')
  const timer = useRef<number>(undefined)
  const version = useRef(0)
  const [pending, setPending] = useState<Command[]>([])
  const writing = useRef(0)
  const queue = useRef(Promise.resolve())
  function say(message: string) {
    setNotice(message)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setNotice(''), 4200)
  }
  function switchSession(next: string | null) {
    version.current++
    setToken(next)
    setPending([])
    setBoard(emptyBoard())
    setLoaded(false)
    setOffline(false)
  }
  function reset() {
    // A delayed response from an old session must not clear a newer login.
    if (session() === token) saveSession(null)
    switchSession(session())
  }
  function fail(e: unknown) {
    if (e instanceof RemoteError && e.code === 'expired') reset()
    say(e instanceof Error ? e.message : 'Ocorreu um erro. Tenta novamente.')
  }
  useEffect(() => {
    function syncSession() {
      const current = session()
      if (current !== token) {
        switchSession(current)
        say('')
      }
    }
    window.addEventListener('storage', syncSession)
    window.addEventListener('pageshow', syncSession)
    document.addEventListener('visibilitychange', syncSession)
    syncSession()
    return () => {
      window.removeEventListener('storage', syncSession)
      window.removeEventListener('pageshow', syncSession)
      document.removeEventListener('visibilitychange', syncSession)
    }
  }, [token])
  useEffect(() => {
    if (!token) return
    let disposed = false,
      reading = false,
      live = false,
      queued = false
    let timer: number | undefined
    function schedule(delay: number) {
      if (disposed || document.hidden) return
      window.clearTimeout(timer)
      timer = window.setTimeout(refresh, delay)
    }
    // Coalesce bursts. If an event arrives during a read or a write, read again
    // after it finishes so that another person's change cannot be lost.
    function changed() {
      queued = true
      schedule(60)
    }
    async function refresh() {
      if (!token || disposed || document.hidden || reading) return
      if (writing.current) {
        schedule(100)
        return
      }
      queued = false
      reading = true
      const start = version.current
      let success = false
      try {
        const response = await send(token, { op: 'read' })
        if (disposed || start !== version.current || session() !== token) return
        success = true
        setBoard(response)
        setLoaded(true)
        setOffline(false)
      } catch (e) {
        if (disposed || start !== version.current || session() !== token) return
        if (e instanceof RemoteError && e.code === 'expired') fail(e)
        else setOffline(true)
      } finally {
        reading = false
        // A periodic read also covers a missed event on an apparently healthy socket.
        schedule(queued || start !== version.current ? 60 : live && success ? 45000 : 3000)
      }
    }
    void refresh()
    let stop: (() => void) | undefined
    try {
      stop = watchBoard(changed, (connected) => {
        live = connected
        if (connected) changed()
        else schedule(1000)
      })
    } catch {
      schedule(3000)
    }
    document.addEventListener('visibilitychange', changed)
    window.addEventListener('online', changed)
    window.addEventListener('pageshow', changed)
    return () => {
      disposed = true
      window.clearTimeout(timer)
      stop?.()
      document.removeEventListener('visibilitychange', changed)
      window.removeEventListener('online', changed)
      window.removeEventListener('pageshow', changed)
    }
  }, [token])
  async function act(cmd: Command) {
    if (!token) return false
    // Keep fast taps responsive while preserving their order on the server.
    const toggle = 'value' in cmd
    writing.current++
    version.current++
    if (toggle) setPending((old) => [...old, cmd])
    else setBusy(true)
    let ok = false
    queue.current = queue.current.then(async () => {
      try {
        if (session() !== token) return
        const data = await send(token, cmd)
        if (session() !== token) return
        setBoard(data)
        setOffline(false)
        ok = true
      } catch (e) {
        if (session() === token) fail(e)
      } finally {
        writing.current--
        if (toggle) setPending((old) => old.filter((c) => c !== cmd))
        else setBusy(false)
      }
    })
    await queue.current
    return ok
  }
  async function enter(credential: string) {
    setBusy(true)
    try {
      const next = await login(credential)
      saveSession(next)
      switchSession(next)
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }
  function exit() {
    if (!token) return
    reset()
    say('Sessão terminada.')
    void send(token, { op: 'logout' }).catch((e) => {
      if (!session() && !(e instanceof RemoteError && e.code === 'expired'))
        say('Saíste deste navegador. O servidor não confirmou a saída.')
    })
  }
  return {
    board: pending.reduce(simulate, board),
    saving: pending.length > 0,
    guest: !token,
    loading: !!token && !loaded,
    busy,
    offline,
    act,
    enter,
    exit,
    notice,
    say,
  }
}
