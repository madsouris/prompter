import { Moon, Sun } from 'lucide-react'
import { Button } from 'glisse'
import type { Theme } from '../types'

interface ThemeSwitchProps {
  theme: Theme
  onChange: (theme: Theme) => void
}

export function ThemeSwitch({ theme, onChange }: ThemeSwitchProps) {
  return (
    <div className="theme-switch" role="group" aria-label="Color theme">
      <Button
        size="sm"
        variant={theme === 'light' ? 'filled' : 'glass'}
        icon={<Sun strokeWidth={1.7} />}
        aria-label="Light theme"
        onClick={() => onChange('light')}
      />
      <Button
        size="sm"
        variant={theme === 'dark' ? 'filled' : 'glass'}
        icon={<Moon strokeWidth={1.7} />}
        aria-label="Dark theme"
        onClick={() => onChange('dark')}
      />
    </div>
  )
}
