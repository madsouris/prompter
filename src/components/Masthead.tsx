import { Code2 } from 'lucide-react'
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
    <header className="masthead">
      <div className="brand" aria-label="Prompter">
        <span className="brand__mark"><LogoMark /></span>
        <Wordmark />
      </div>
      <span className="masthead__tagline">A teleprompter that listens</span>
      <div className="masthead__tools">
        <span className={speechSupported ? 'engine-status' : 'engine-status engine-status--off'}>
          <span className="engine-status__lamp" />
          {speechSupported ? 'Chrome voice engine ready' : 'Auto pace ready'}
        </span>
        <ThemeSwitch theme={theme} onChange={onThemeChange} />
        <a
          className="icon-button"
          href="https://github.com/madsouris/prompter"
          target="_blank"
          rel="noreferrer"
          aria-label="Open Prompter on GitHub"
          title="View source on GitHub"
        >
          <Code2 size={15} strokeWidth={1.7} />
        </a>
      </div>
    </header>
  )
}
