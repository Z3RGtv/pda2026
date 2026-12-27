import { useEffect, useRef, useState } from 'react'
import { preview, simulate, type Board, type Command } from './model'
import { clear, login, RemoteError, send, session } from './remote'

export function useParty() {
  const [board, setBoard] = useState<Board>(preview)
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
  function reset() {
    version.current++
    clear()
    setToken(null)
    setPending([])
    setBoard(preview())
    setLoaded(false)
    setOffline(false)
  }
  function fail(e: unknown) {
    if (e instanceof RemoteError && e.code === 'expired') reset()
    say(e instanceof Error ? e.message : 'Ocorreu um erro. Tenta novamente.')
  }
  useEffect(() => {
    if (!token) return
    let disposed = false,
      reading = false
    async function refresh() {
      if (!token || writing.current || reading || document.hidden) return
      reading = true
      const start = version.current
      try {
        const response = await send(token, { op: 'read' })
        if (disposed || start !== version.current) return
        setBoard(response)
        setLoaded(true)
        setOffline(false)
      } catch (e) {
        if (disposed || start !== version.current) return
        if (e instanceof RemoteError && e.code === 'expired') fail(e)
        else setOffline(true)
      } finally {
        reading = false
      }
    }
    void refresh()
    const poll = window.setInterval(refresh, 10000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('online', refresh)
    return () => {
      disposed = true
      window.clearInterval(poll)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('online', refresh)
    }
  }, [token])
  async function act(cmd: Command) {
    if (!token) {
      setBoard((b) => simulate(b, cmd))
      say('Demonstração · Entra com o Google para participar na lista real.')
      return true
    }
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
        fail(e)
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
      setToken(await login(credential))
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }
  function exit() {
    if (token) void send(token, { op: 'logout' }).catch(() => {})
    reset()
    say('Sessão terminada.')
  }
  return {
    board: pending.reduce(simulate, board),
    saving: pending.length > 0,
    demo: !token,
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
