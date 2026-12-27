import { useEffect, useRef, useState } from 'react'
import { googleId } from './remote'

type GoogleAPI = {
  initialize: (opts: {
    client_id: string
    callback: (r: { credential: string }) => void
    auto_select: boolean
  }) => void
  renderButton: (target: HTMLElement, opts: Record<string, unknown>) => void
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleAPI } }
  }
}

export function Google({ onEnter }: { onEnter: (credential: string) => void }) {
  const area = useRef<HTMLDivElement>(null)
  const callback = useRef(onEnter)
  callback.current = onEnter
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const node = area.current!
    const go = () => {
      const api = window.google?.accounts.id
      if (!api) {
        setFailed(true)
        return
      }
      api.initialize({
        client_id: googleId,
        auto_select: false,
        callback: (r) => callback.current(r.credential),
      })
      api.renderButton(node, {
        type: 'standard',
        text: 'continue_with',
        shape: 'pill',
        theme: 'outline',
        size: 'large',
        locale: 'pt-PT',
        width: 264,
      })
    }
    if (window.google) {
      go()
      return
    }
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client?hl=pt-PT'
    script.async = true
    script.onload = go
    script.onerror = () => setFailed(true)
    document.head.append(script)
    return () => {
      script.remove()
      script.onload = null
      script.onerror = null
    }
  }, [attempt])
  return failed ? (
    <button
      className="secondary"
      type="button"
      onClick={() => {
        setFailed(false)
        setAttempt((i) => i + 1)
      }}
    >
      Tentar de novo
    </button>
  ) : (
    <div className="g-signin" ref={area} />
  )
}
