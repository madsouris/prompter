import { Code2 } from 'lucide-react'
import { Toolbar } from 'glisse'
import type { Theme } from '../types'
import { LogoMark, Wordmark } from './Logo'
import { ThemeSwitch } from './ThemeSwitch'

interface MastheadProps {
  theme: Theme
  onThemeChange: (theme: Theme) => void
  speechSupported: boolean
}

export function Masthead({ theme, onThemeChange, speechSupported }: MastheadProps) {
  return (
    <Toolbar
      aria-label="Prompter"
      className="masthead"
      items={[
        <div className="brand" key="brand" aria-label="Prompter">
          <span className="brand__mark"><LogoMark /></span>
          <Wordmark />
        </div>,
        <span className="masthead__tagline" key="tagline">A teleprompter that listens</span>,
        'spacer',
        <span
          className={speechSupported ? 'engine-status' : 'engine-status engine-status--off'}
          key="engine"
        >
          <span className="engine-status__lamp" />
          {speechSupported ? 'Chrome voice engine ready' : 'Auto pace ready'}
        </span>,
        <ThemeSwitch key="theme" theme={theme} onChange={onThemeChange} />,
        [
          {
            label: 'View source on GitHub',
            icon: <Code2 />,
            href: 'https://github.com/madsouris/prompter',
            target: '_blank',
          },
        ],
      ]}
    />
  )
}
