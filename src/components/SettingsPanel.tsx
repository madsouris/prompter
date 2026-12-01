import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { formatDuration } from '../lib/script'
import type { OnDeviceSpeechState, SpeechEngine } from '../lib/speech'
import type { PrompterSettings, Theme } from '../types'
import { AlignControl, RangeField, Toggle, TypefaceControl } from './ui'
import { ThemeSwitch } from './ThemeSwitch'

interface SettingsPanelProps {
  open: boolean
  settings: PrompterSettings
  theme: Theme
  onChange: (patch: Partial<PrompterSettings>) => void
  onThemeChange: (theme: Theme) => void
  onClose: () => void
  onExit: () => void
  voiceSupported: boolean
  onDeviceState: OnDeviceSpeechState
  engine: SpeechEngine | null
  language: string
  installElapsed: number
  onInstallOnDevice: () => void
}

function onDeviceLabel(state: OnDeviceSpeechState): string {
  switch (state) {
    case 'checking':
      return 'Checking'
    case 'unsupported':
      return 'Unsupported'
    case 'available':
      return 'Ready'
    case 'downloadable':
      return 'Downloadable'
    case 'downloading':
      return 'Downloading'
    case 'installing':
      return 'Installing'
    case 'unavailable':
      return 'Unavailable'
    default:
      return 'Failed'
  }
}

function onDeviceCopy(state: OnDeviceSpeechState, language: string, engine: SpeechEngine | null): string {
  switch (state) {
    case 'checking':
      return 'Checking whether this Chrome has an on-device language pack.'
    case 'unsupported':
      return 'This Chrome build does not expose on-device speech. Voice follow uses the cloud service.'
    case 'available':
      return engine === 'on-device'
        ? 'Active. Audio is being processed on this device.'
        : 'Installed. Voice follow will prefer on-device processing the next time it starts.'
    case 'downloadable':
    case 'downloading':
      return `Download the ${language} language pack once to keep speech on this device and avoid cloud-service dropouts.`
    case 'installing':
      return 'Chrome is downloading the language pack. It does not expose a percentage; keep this tab open.'
    case 'unavailable':
      return `Chrome has no on-device pack for ${language}. Cloud speech is still available.`
    default:
      return 'The on-device pack could not be checked or installed. Try again, or keep using cloud speech.'
  }
}

export function SettingsPanel({
  open,
  settings,
  theme,
  onChange,
  onThemeChange,
  onClose,
  onExit,
  voiceSupported,
  onDeviceState,
  engine,
  language,
  installElapsed,
  onInstallOnDevice,
}: SettingsPanelProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const canInstall =
    onDeviceState === 'downloadable' ||
    onDeviceState === 'downloading' ||
    onDeviceState === 'error'

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null
      window.requestAnimationFrame(() => closeRef.current?.focus())
    } else {
      previousFocusRef.current?.focus()
    }
  }, [open])

  return (
    <>
      {open ? <div className="prompter__drawer-backdrop" onClick={onClose} aria-hidden="true" /> : null}
      <aside
        className="prompter__drawer"
        data-open={open}
        role="dialog"
        aria-modal={open}
        aria-label="Prompter controls"
        aria-hidden={!open}
      >
        <div className="prompter__drawer-head">
          <h2 className="prompter__drawer-title" id="prompter-settings-title">
            Make it <em>yours.</em>
          </h2>
          <button ref={closeRef} type="button" className="prompter__drawer-close" onClick={onClose} aria-label="Close controls">
            <X size={15} strokeWidth={1.7} />
          </button>
        </div>

        <p className="prompter__drawer-section-label">Reading</p>
        <TypefaceControl value={settings.fontFamily} onChange={(fontFamily) => onChange({ fontFamily })} />

        <div className="drawer-row">
          <RangeField
            label="Size"
            value={settings.fontSize}
            min={32}
            max={128}
            step={2}
            display={`${settings.fontSize}px`}
            onChange={(fontSize) => onChange({ fontSize })}
          />
          <RangeField
            label="Weight"
            value={settings.fontWeight}
            min={300}
            max={800}
            step={50}
            display={`${settings.fontWeight}`}
            onChange={(fontWeight) => onChange({ fontWeight })}
          />
        </div>

        <div className="drawer-row">
          <RangeField
            label="Leading"
            value={settings.lineHeight}
            min={1.05}
            max={1.7}
            step={0.01}
            display={settings.lineHeight.toFixed(2)}
            onChange={(lineHeight) => onChange({ lineHeight })}
          />
          <RangeField
            label="Line length"
            value={settings.maxLineWords}
            min={12}
            max={30}
            step={1}
            display={`${settings.maxLineWords} words`}
            onChange={(maxLineWords) => onChange({ maxLineWords })}
          />
        </div>

        <div className="control-bottom">
          <div className="toggle-row">
            <Toggle label="Eye line" on={settings.showGuide} onChange={(showGuide) => onChange({ showGuide })} />
            <Toggle label="Mirror" on={settings.mirror} onChange={(mirror) => onChange({ mirror })} />
            <Toggle
              label="Smart breaks"
              on={settings.smartLineBreaks}
              onChange={(smartLineBreaks) => onChange({ smartLineBreaks })}
            />
          </div>
          <AlignControl value={settings.textAlign} onChange={(textAlign) => onChange({ textAlign })} />
        </div>

        <p className="prompter__drawer-section-label">Pace</p>
        <div className="control-block">
          <div className="control-heading">
            <span>Scroll mode</span>
            <output>
              {!settings.autoPace ? 'Manual' : settings.voiceFollow && voiceSupported ? 'Voice follow' : 'Auto pace'}
            </output>
          </div>
          <div className="toggle-row">
            <Toggle
              label="Auto pace"
              on={settings.autoPace}
              onChange={(autoPace) => onChange({ autoPace })}
            />
            <Toggle
              label="Voice follow"
              on={settings.autoPace && settings.voiceFollow && voiceSupported}
              disabled={!settings.autoPace || !voiceSupported}
              onChange={(voiceFollow) => onChange({ voiceFollow })}
            />
          </div>
          {settings.autoPace ? (
            <div className="drawer-speed">
              <RangeField
                label="Auto pace speed"
                value={settings.autoScrollWpm}
                min={70}
                max={240}
                step={5}
                display={`${settings.autoScrollWpm} wpm`}
                onChange={(autoScrollWpm) => onChange({ autoScrollWpm })}
              />
            </div>
          ) : (
            <p className="pace-off-note">
              Auto pace is off. Use <kbd>↑</kbd> <kbd>↓</kbd> to move the script.
            </p>
          )}
          <p className="pace-help">
            Turn auto pace off for manual arrows only. Voice follow takes priority when it is on.
          </p>
        </div>

        <p className="prompter__drawer-section-label">Speech</p>
        <div className="speech-engine">
          <div className="speech-engine__head">
            <span className="speech-engine__title">On-device recognition</span>
            <span className="engine-badge" data-state={onDeviceState}>{onDeviceLabel(onDeviceState)}</span>
          </div>
          <p className="speech-engine__copy">{onDeviceCopy(onDeviceState, language, engine)}</p>
          {canInstall ? (
            <button type="button" className="engine-action" onClick={onInstallOnDevice}>
              {onDeviceState === 'error' ? 'Try again' : 'Download language pack'}
            </button>
          ) : null}
          {onDeviceState === 'installing' ? (
            <button type="button" className="engine-action" disabled>
              Downloading…{installElapsed > 0 ? ` ${formatDuration(installElapsed)}` : ''}
            </button>
          ) : null}
        </div>

        <div className="control-bottom">
          <span className="control-heading" style={{ marginBottom: 0 }}>Surface</span>
          <ThemeSwitch theme={theme} onChange={onThemeChange} />
        </div>

        <p className="prompter__drawer-section-label">Keyboard</p>
        <div className="shortcut-list">
          <div className="shortcut"><span>Play / pause</span><span className="shortcut__keys"><kbd>Space</kbd></span></div>
          <div className="shortcut"><span>Previous / next line</span><span className="shortcut__keys"><kbd>↑</kbd><kbd>↓</kbd></span></div>
          <div className="shortcut"><span>Nudge size</span><span className="shortcut__keys"><kbd>+</kbd><kbd>−</kbd></span></div>
          <div className="shortcut"><span>Full screen</span><span className="shortcut__keys"><kbd>F</kbd></span></div>
          <div className="shortcut"><span>Mirror text</span><span className="shortcut__keys"><kbd>M</kbd></span></div>
          <div className="shortcut"><span>Exit prompter</span><span className="shortcut__keys"><kbd>Esc</kbd></span></div>
        </div>

        <div className="drawer-actions">
          <button type="button" className="drawer-button" onClick={onExit}>Exit prompter</button>
          <button type="button" className="drawer-button drawer-button--primary" onClick={onClose}>Done</button>
        </div>

        <p className="prompter__drawer-footer">
          Everything is stored in this browser. Voice follow prefers on-device speech when installed;
          otherwise Chrome’s cloud speech service may process audio.
        </p>
      </aside>
    </>
  )
}
