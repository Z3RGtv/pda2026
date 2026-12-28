import { useEffect, useState } from 'react'
import { Check, MonitorSmartphone, Moon, Sun } from 'lucide-react'
import { storage } from './storage'

const choices = [
  { id: 'auto', title: 'Automático', Icon: MonitorSmartphone },
  { id: 'light', title: 'Claro', Icon: Sun },
  { id: 'dark', title: 'Escuro', Icon: Moon },
]
const media = matchMedia('(prefers-color-scheme: dark)')
const key = 'meia-noite:tema'
export function useTheme() {
  const [preference, set] = useState(() => storage.getItem(key) || 'auto')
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
  return {
    dark,
    preference,
    choose: (id: string) => {
      storage.setItem(key, id)
      set(id)
    },
  }
}
export function ThemeOptions({
  theme,
  close,
}: {
  theme: ReturnType<typeof useTheme>
  close: () => void
}) {
  return (
    <div className="themes">
      {choices.map(({ id, title, Icon }) => (
        <button
          key={id}
          aria-pressed={theme.preference === id}
          onClick={() => {
            theme.choose(id)
            close()
          }}
        >
          <Icon size={20} />
          {title}
          {theme.preference === id && <Check size={18} />}
        </button>
      ))}
    </div>
  )
}
