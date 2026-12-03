import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { Button, Glass } from 'glisse'
import type { Theme } from '../types'
import { GithubMark, LogoMark, Wordmark } from './Logo'
import { ThemeSwitch } from './ThemeSwitch'

interface PrivacyProps {
  theme: Theme
  onThemeChange: (theme: Theme) => void
  onBack: () => void
}

const REPOSITORY = 'https://github.com/madsouris/prompter'

export function Privacy({ theme, onThemeChange, onBack }: PrivacyProps) {
  return (
    <div className="privacy">
      <header className="privacy__masthead">
        <div className="brand" aria-label="Prompter">
          <span className="brand__mark"><LogoMark /></span>
          <Wordmark />
        </div>
        <div className="privacy__tools">
          <ThemeSwitch theme={theme} onChange={onThemeChange} />
          <Button size="lg" icon={<ArrowLeft />} onClick={onBack}>
            Back
          </Button>
        </div>
      </header>

      <main className="privacy__main">
        <Glass className="privacy__card" style={{ borderRadius: 32 }}>
          <p className="label label--ink privacy__eyebrow">
            <ShieldCheck size={14} strokeWidth={1.8} aria-hidden="true" />
            Privacy, plainly
          </p>
          <h1>Your script stays here. Your voice is Chrome’s business.</h1>
          <p className="privacy__lede">
            Prompter is a static page. There is no account, no analytics, and no application server
            that receives your script or your microphone audio.
          </p>

          <div className="privacy__grid">
            <section>
              <h2>We collect nothing</h2>
              <p>
                Your script is saved in this browser with <code>localStorage</code>. There is no
                upload path, no tracking pixel, and no third-party analytics. Clearing the script in
                the studio removes it from this browser.
              </p>
            </section>
            <section>
              <h2>Chrome processes the voice</h2>
              <p>
                Voice follow uses Chrome’s Web Speech API. When Chrome’s on-device language pack is
                installed, audio is processed locally. Otherwise Chrome may send microphone audio to
                Google’s speech-recognition service. Prompter never receives or stores that audio.
              </p>
            </section>
            <section>
              <h2>The source is public</h2>
              <p>
                The complete app is on GitHub. You can inspect what it does, run it yourself, or
                report an issue. Nothing is hidden behind a service.
              </p>
            </section>
          </div>

          <div className="privacy__actions">
            <Button
              variant="filled"
              size="lg"
              icon={<GithubMark />}
              onClick={() => window.open(REPOSITORY, '_blank', 'noreferrer')}
            >
              View source on GitHub
            </Button>
            <Button size="lg" icon={<ArrowLeft />} onClick={onBack}>
              Back to Prompter
            </Button>
          </div>
        </Glass>
      </main>
    </div>
  )
}
