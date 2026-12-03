import { Button, Toolbar } from 'glisse'
import type { Theme } from '../types'
import { GithubMark, LogoMark, Wordmark } from './Logo'
import { ThemeSwitch } from './ThemeSwitch'

interface MastheadProps {
  theme: Theme
  onThemeChange: (theme: Theme) => void
}

const REPOSITORY = 'https://github.com/madsouris/prompter'

export function Masthead({ theme, onThemeChange }: MastheadProps) {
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
        <div className="masthead__tools" key="tools">
          <ThemeSwitch theme={theme} onChange={onThemeChange} />
          <Button
            size="lg"
            icon={<GithubMark />}
            aria-label="Open Prompter on GitHub"
            title="View source on GitHub"
            onClick={() => window.open(REPOSITORY, '_blank', 'noreferrer')}
          />
        </div>,
      ]}
    />
  )
}
