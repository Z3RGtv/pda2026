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
      Tentar ligar ao Google de novo
    </button>
  ) : (
    <div className="g-signin" ref={area} />
  )
}

export function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5 5 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76a6.6 6.6 0 0 1-3.72 1.06c-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path fill="#FBBC05" d="M5.84 14.11a6.65 6.65 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9z" />
      <path
        fill="#EA4335"
        d="M12 5.36c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.57 10.57 0 0 0 12 1a11 11 0 0 0-9.82 6.05l3.66 2.84C6.71 7.29 9.14 5.36 12 5.36Z"
      />
    </svg>
  )
}
