import { useEffect, useState } from 'react'
import { Check, MonitorSmartphone, Moon, Sun } from 'lucide-react'
import { Modal } from './Controls'

const choices = [
  { id: 'auto', title: 'Automático', Icon: MonitorSmartphone },
  { id: 'light', title: 'Claro', Icon: Sun },
  { id: 'dark', title: 'Escuro', Icon: Moon },
]
const media = matchMedia('(prefers-color-scheme: dark)')
const key = 'meia-noite:tema'
export function Theme() {
  const [dialog, open] = useState(false)
  const [preference, set] = useState(() => localStorage.getItem(key) || 'auto')
  const [night, setNight] = useState(media.matches)
  const dark = preference === 'dark' || (preference === 'auto' && night)
  useEffect(() => {
    const sync = () => setNight(media.matches)
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document
      .querySelector('meta[name=theme-color]')!
      .setAttribute('content', dark ? '#19192b' : '#ffffff')
  }, [dark])
  return (
    <>
      <button className="subtle theme" onClick={() => open(true)} title="Tema" aria-label="Mudar tema">
        {dark ? <Sun size={19} /> : <Moon size={18} />}
      </button>
      {dialog && (
        <Modal title="Tema" close={() => open(false)}>
          <p>O modo automático acompanha o tema do teu dispositivo.</p>
          <div className="themes">
            {choices.map(({ id, title, Icon }) => (
              <button
                key={id}
                aria-pressed={preference === id}
                onClick={() => {
                  localStorage.setItem(key, id)
                  set(id)
                  open(false)
                }}
              >
                <Icon size={20} />
                {title}
                {preference === id && <Check size={18} />}
              </button>
            ))}
          </div>
        </Modal>
      )}
    </>
  )
}
