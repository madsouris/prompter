import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type RefObject,
} from 'react'
import {
  ArrowDown,
  ClipboardPaste,
  Download,
  FileText,
  Gauge,
  Info,
  Maximize2,
  Mic,
  Trash2,
  Upload,
} from 'lucide-react'
import { Button, Glass, Progress, Switch, Toolbar } from 'glisse'
import { browserSupportMessage, detectCurrentBrowser } from '../lib/browser'
import { FONT_LABELS, FONT_STACKS, SAMPLE_SCRIPT } from '../lib/constants'
import { formatDuration, type ParsedScript } from '../lib/script'
import type { PrompterSettings, Theme } from '../types'
import { Masthead } from './Masthead'
import { AlignControl, RangeField, Toggle, TypefaceControl } from './ui'

export type SaveState = 'saved' | 'saving' | 'error'

interface StudioProps {
  text: string
  parsed: ParsedScript
  settings: PrompterSettings
  theme: Theme
  saveState: SaveState
  speechSupported: boolean
  editorRef: RefObject<HTMLTextAreaElement | null>
  onTextChange: (value: string) => void
  onSettingsChange: (patch: Partial<PrompterSettings>) => void
  onThemeChange: (theme: Theme) => void
  onStart: () => void
  onPaste: () => void
  onExport: () => void
  onClear: () => void
  onLoadSample: () => void
  onImportFile: (file: File) => void
}

export function Studio({
  text,
  parsed,
  settings,
  theme,
  saveState,
  speechSupported,
  editorRef,
  onTextChange,
  onSettingsChange,
  onThemeChange,
  onStart,
  onPaste,
  onExport,
  onClear,
  onLoadSample,
  onImportFile,
}: StudioProps) {
  const jumpToScript = () => {
    const target = document.getElementById('script')
    if (!target) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
    window.setTimeout(() => editorRef.current?.focus({ preventScroll: true }), reduced ? 0 : 480)
  }

  return (
    <div className="app-shell">
      <Masthead theme={theme} onThemeChange={onThemeChange} />
      <Hero onJump={jumpToScript} speechSupported={speechSupported} />
      <main className="studio-grid">
        <EditorPanel
          text={text}
          parsed={parsed}
          saveState={saveState}
          editorRef={editorRef}
          onTextChange={onTextChange}
          onPaste={onPaste}
          onExport={onExport}
          onClear={onClear}
          onLoadSample={onLoadSample}
          onImportFile={onImportFile}
        />
        <StagePanel
          parsed={parsed}
          settings={settings}
          speechSupported={speechSupported}
          onSettingsChange={onSettingsChange}
          onStart={onStart}
        />
      </main>
      <footer className="site-foot">
        <div className="site-foot__group">
          <a href="#privacy">Privacy</a>
        </div>
        <div className="site-foot__group">
          <a href="https://github.com/madsouris/prompter" target="_blank" rel="noreferrer">
            Source <span aria-hidden="true">↗</span>
          </a>
        </div>
      </footer>
    </div>
  )
}

function Hero({ onJump, speechSupported }: { onJump: () => void; speechSupported: boolean }) {
  const support = browserSupportMessage(detectCurrentBrowser(), speechSupported)

  return (
    <section className="hero hero--stacked" aria-labelledby="hero-title">
      <Glass className="hero__plate" style={{ borderRadius: 36 }}>
        <div className="hero__kicker">
          <span
            className="hero__tally"
            data-state={support.supported ? 'supported' : 'unsupported'}
            aria-hidden="true"
          />
          <span className="label label--ink">{support.message}</span>
        </div>
        <h1 id="hero-title">
          Paste your script.
          <br />
          <em>Take the room.</em>
        </h1>
        <p className="hero__lede">
          Type or paste below, choose voice follow or auto pace, then start reading.
          Prompter keeps the line at eye level while you talk.
        </p>
        <Button
          className="hero__jump"
          variant="filled"
          size="lg"
          icon={<ArrowDown strokeWidth={1.7} aria-hidden="true" />}
          onClick={onJump}
        >
          Jump to the script
        </Button>
      </Glass>
    </section>
  )
}

interface EditorPanelProps {
  text: string
  parsed: ParsedScript
  saveState: SaveState
  editorRef: RefObject<HTMLTextAreaElement | null>
  onTextChange: (value: string) => void
  onPaste: () => void
  onExport: () => void
  onClear: () => void
  onLoadSample: () => void
  onImportFile: (file: File) => void
}

function EditorPanel({
  text,
  parsed,
  saveState,
  editorRef,
  onTextChange,
  onPaste,
  onExport,
  onClear,
  onLoadSample,
  onImportFile,
}: EditorPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [dragging, setDragging] = useState(false)
  const confirmTimer = useRef<number | null>(null)
  const isSample = text.trim() === SAMPLE_SCRIPT.trim()

  useEffect(() => {
    return () => {
      if (confirmTimer.current !== null) window.clearTimeout(confirmTimer.current)
    }
  }, [])

  const handleClear = () => {
    if (!text.trim()) return
    if (!confirmClear) {
      setConfirmClear(true)
      if (confirmTimer.current !== null) window.clearTimeout(confirmTimer.current)
      confirmTimer.current = window.setTimeout(() => setConfirmClear(false), 3200)
      return
    }

    setConfirmClear(false)
    onClear()
    window.requestAnimationFrame(() => editorRef.current?.focus())
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files[0]
    if (file) onImportFile(file)
  }

  const saveLabel =
    saveState === 'saving' ? 'Saving locally' : saveState === 'error' ? 'Local save blocked' : 'Saved locally'

  return (
    <section className="panel" id="script" aria-labelledby="script-panel-title">
      <div className="panel-head">
        <span className="panel-head__index">01</span>
        <h2 className="panel-head__title" id="script-panel-title">Your script</h2>
        <span className="panel-head__meta">
          {isSample ? <span className="sample-chip">Demo</span> : null}
          <span>{parsed.isEmpty ? 'Waiting for copy' : `${parsed.segments.length} lines`}</span>
        </span>
      </div>

      <Glass
        className="editor-shell"
        style={{ borderRadius: 22 }}
        data-dragging={dragging}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <Toolbar
          aria-label="Script actions"
          className="editor-toolbar"
          items={[
            [
              { label: 'Paste from clipboard', icon: <ClipboardPaste />, onSelect: onPaste },
              { label: 'Open a text file', icon: <Upload />, onSelect: () => fileRef.current?.click() },
              { label: 'Download script', icon: <Download />, onSelect: onExport, disabled: parsed.isEmpty },
              { label: 'Load the demo script', icon: <FileText />, onSelect: onLoadSample },
            ],
            'spacer',
            <Button
              key="clear"
              size="sm"
              destructive
              onClick={handleClear}
              disabled={parsed.isEmpty}
              aria-label={confirmClear ? 'Confirm clear script' : 'Clear script'}
            >
              <Trash2 strokeWidth={1.8} aria-hidden="true" />
              {confirmClear ? 'Sure?' : 'Clear'}
            </Button>,
          ]}
        />

        <textarea
          ref={editorRef}
          className="editor-textarea"
          value={text}
          onChange={(event) => onTextChange(event.target.value)}
          placeholder={'Paste your talk, script, or rough notes here.\n\nOne idea per line. Empty lines become paragraph pauses.'}
          spellCheck
          aria-label="Script editor"
        />

        <div className="editor-footer">
          <span className="editor-stat"><strong>{parsed.wordCount.toLocaleString()}</strong> <span className="editor-stat__unit">words</span></span>
          <span className="editor-stat"><strong>{parsed.sentenceCount}</strong> <span className="editor-stat__unit">sentences</span></span>
          <span className="editor-stat"><strong>{formatDuration(parsed.readingSeconds)}</strong> <span className="editor-stat__unit">read</span></span>
          <span className="save-state" data-state={saveState}>
            <span className="save-state__dot" aria-hidden="true" />
            {saveLabel}
          </span>
        </div>
      </Glass>

      <div className="editor-hint">
        <Info size={12} aria-hidden="true" />
        <span>
          Paste or drop a <code>.txt</code> file. {!parsed.isEmpty ? 'Press Start prompter when you are ready.' : 'Need a starting point?'}{' '}
          {parsed.isEmpty ? (
            <Button size="sm" onClick={onLoadSample}>Load the sample script</Button>
          ) : (
            <span>Everything is stored on this device.</span>
          )}
        </span>
      </div>

      <input
        ref={fileRef}
        className="sr-only"
        type="file"
        accept=".txt,.md,.markdown,text/plain,text/markdown"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onImportFile(file)
          event.target.value = ''
        }}
      />
    </section>
  )
}

interface StagePanelProps {
  parsed: ParsedScript
  settings: PrompterSettings
  speechSupported: boolean
  onSettingsChange: (patch: Partial<PrompterSettings>) => void
  onStart: () => void
}

function StagePanel({ parsed, settings, speechSupported, onSettingsChange, onStart }: StagePanelProps) {
  const autoPaceOn = settings.autoPace
  const voiceOn = autoPaceOn && settings.voiceFollow && speechSupported
  const paceLabel = !autoPaceOn ? 'Manual' : voiceOn ? 'Voice follow' : 'Auto pace'
  const launchMeta = !autoPaceOn
    ? 'Full screen · manual arrows'
    : voiceOn
      ? 'Full screen · mic on'
      : `Full screen · ${settings.autoScrollWpm} wpm`
  const previewSegments = parsed.segments.slice(0, 3)
  const placeholder = [
    'Your first line will land here.',
    'Type or paste a script, then take the stage.',
  ]

  const promptStyle = {
    '--prompt-font': FONT_STACKS[settings.fontFamily],
    '--prompt-size': `${settings.fontSize}px`,
    '--prompt-weight': settings.fontWeight,
    '--prompt-leading': settings.lineHeight,
    '--prompt-align': settings.textAlign,
  } as CSSProperties

  return (
    <section className="panel" aria-labelledby="stage-panel-title">
      <div className="panel-head">
        <span className="panel-head__index">02</span>
        <h2 className="panel-head__title" id="stage-panel-title">The stage</h2>
        <span className="panel-head__meta">
          <span>{settings.fontSize}px · {settings.fontWeight}</span>
          <span>{formatDuration(parsed.readingSeconds)} · {parsed.segments.length} lines</span>
        </span>
      </div>

      <Glass className="stage-frame" style={{ borderRadius: 24 }}>
        <div className="stage-chrome">
          <span className="tally"><span className="tally__lamp" aria-hidden="true" />Ready</span>
          <span className="stage-chrome__take">Take 01</span>
          <div className="stage-chrome__right">
            <span>{paceLabel}</span>
            <span>16:9</span>
          </div>
        </div>
        <div className="stage-body" style={promptStyle}>
          <div className="stage-copy">
            {previewSegments.length > 0
              ? previewSegments.map((segment) => <p key={segment.id}>{segment.text}</p>)
              : placeholder.map((line) => <p key={line}>{line}</p>)}
          </div>
          {settings.showGuide ? <span className="stage-guide" aria-hidden="true">Eye line</span> : null}
        </div>
        <div className="stage-frame__footer">
          <span className="stage-meter" aria-hidden="true">
            {Array.from({ length: 8 }, (_, index) => <i key={index} />)}
          </span>
          <span>{parsed.wordCount.toLocaleString()} words</span>
          <span className="stage-frame__mode">{paceLabel}</span>
        </div>
        <Progress
          className="stage-progress"
          aria-label="Preview progress"
          value={parsed.isEmpty ? 0 : 0.14}
        />
      </Glass>

      <div className="stage-controls">
        <div className="control-block">
          <div className="control-heading">
            <span>Pace</span>
            <output>{paceLabel}</output>
          </div>
          <div className="assist-grid">
            <label className="assist-toggle" data-on={autoPaceOn}>
              <span className="assist-toggle__icon"><Gauge size={14} aria-hidden="true" /></span>
              <span className="assist-toggle__body">
                <span className="assist-toggle__title">Auto pace</span>
                <span className="assist-toggle__meta">
                  {autoPaceOn ? `${settings.autoScrollWpm} wpm · auto scroll` : 'Off · arrows only'}
                </span>
              </span>
              <Switch
                aria-label="Enable auto pace"
                checked={autoPaceOn}
                onCheckedChange={(autoPace) => onSettingsChange({ autoPace })}
              />
            </label>

            <label className="assist-toggle" data-on={voiceOn}>
              <span className="assist-toggle__icon"><Mic size={14} aria-hidden="true" /></span>
              <span className="assist-toggle__body">
                <span className="assist-toggle__title">Voice follow</span>
                <span className="assist-toggle__meta">
                  {!speechSupported
                    ? 'Chrome only'
                    : !autoPaceOn
                      ? 'Needs auto pace'
                      : voiceOn
                        ? 'Mic drives the scroll'
                        : 'Timed fallback'}
                </span>
              </span>
              <Switch
                aria-label="Enable voice follow"
                checked={voiceOn}
                disabled={!autoPaceOn || !speechSupported}
                onCheckedChange={(voiceFollow) => onSettingsChange({ voiceFollow })}
              />
            </label>
          </div>

          {autoPaceOn ? (
            <div className="pace-speed">
              <RangeField
                label="Auto pace speed"
                value={settings.autoScrollWpm}
                min={70}
                max={240}
                step={5}
                display={`${settings.autoScrollWpm} wpm`}
                onChange={(autoScrollWpm) => onSettingsChange({ autoScrollWpm })}
              />
            </div>
          ) : (
            <p className="pace-off-note">
              Auto pace is off. The script holds still; use <kbd>↑</kbd> <kbd>↓</kbd> in the prompter.
            </p>
          )}
          <p className="pace-help">
            Voice follow takes priority when it is on. Auto pace sets the steady scroll speed when it is not.
          </p>
        </div>

        <div className="control-block">
          <div className="control-heading">
            <span>Reading face</span>
            <output>{FONT_LABELS[settings.fontFamily]}</output>
          </div>
          <TypefaceControl value={settings.fontFamily} onChange={(fontFamily) => onSettingsChange({ fontFamily })} />
        </div>

        <div className="control-block">
          <div className="control-grid">
            <RangeField
              label="Size"
              value={settings.fontSize}
              min={32}
              max={128}
              step={2}
              display={`${settings.fontSize}px`}
              onChange={(fontSize) => onSettingsChange({ fontSize })}
            />
            <RangeField
              label="Weight"
              value={settings.fontWeight}
              min={300}
              max={800}
              step={50}
              display={`${settings.fontWeight}`}
              onChange={(fontWeight) => onSettingsChange({ fontWeight })}
            />
          </div>
        </div>

        <div className="control-bottom">
          <div className="toggle-row">
            <Toggle
              label="Smart line breaks"
              on={settings.smartLineBreaks}
              onChange={(smartLineBreaks) => onSettingsChange({ smartLineBreaks })}
            />
            <Toggle
              label="Eye line"
              on={settings.showGuide}
              onChange={(showGuide) => onSettingsChange({ showGuide })}
            />
          </div>
          <AlignControl value={settings.textAlign} onChange={(textAlign) => onSettingsChange({ textAlign })} />
        </div>

        <div className="launch-footer">
          <Button
            className="launch-button"
            variant="filled"
            size="lg"
            onClick={onStart}
            disabled={parsed.isEmpty}
            aria-label="Start prompter in full screen"
            icon={<Maximize2 strokeWidth={1.7} aria-hidden="true" />}
          >
            <span className="launch-button__text">
              <span className="launch-button__title">Start prompter</span>
              <span className="launch-button__meta">{launchMeta}</span>
            </span>
          </Button>
          <p className="launch-note">
            <Info size={11} aria-hidden="true" />
            {!autoPaceOn
              ? 'Manual mode: use the ↑ and ↓ keys in the prompter.'
              : speechSupported
                ? 'Chrome asks for the microphone once. On-device speech is used when its language pack is installed.'
                : 'Voice follow needs Chrome or a Chromium browser. Auto pace works everywhere.'}
          </p>
        </div>
      </div>
    </section>
  )
}
