import { Moon, Sun } from 'lucide-react'
import type { Theme } from '../types'

interface ThemeSwitchProps {
  theme: Theme
  onChange: (theme: Theme) => void
}

export function ThemeSwitch({ theme, onChange }: ThemeSwitchProps) {
  return (
    <div className="theme-switch" role="group" aria-label="Color theme">
      <button
        type="button"
        className="theme-switch__option"
        data-active={theme === 'light'}
        aria-pressed={theme === 'light'}
        aria-label="Light theme"
        onClick={() => onChange('light')}
      >
        <Sun size={13} strokeWidth={1.7} />
      </button>
      <button
        type="button"
        className="theme-switch__option"
        data-active={theme === 'dark'}
        aria-pressed={theme === 'dark'}
        aria-label="Dark theme"
        onClick={() => onChange('dark')}
      >
        <Moon size={13} strokeWidth={1.7} />
      </button>
    </div>
  )
}
