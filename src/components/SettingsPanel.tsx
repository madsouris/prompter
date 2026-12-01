import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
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
}

export function SettingsPanel({
  open,
  settings,
  theme,
  onChange,
  onThemeChange,
  onClose,
  onExit,
}: SettingsPanelProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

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
          <RangeField
            label="Auto scroll speed"
            value={settings.autoScrollWpm}
            min={70}
            max={240}
            step={5}
            display={`${settings.autoScrollWpm} wpm`}
            onChange={(autoScrollWpm) => onChange({ autoScrollWpm })}
          />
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
          Everything is stored in this browser. Voice follow uses Chrome’s built-in speech recognition.
        </p>
      </aside>
    </>
  )
}
