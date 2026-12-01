import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from 'react'
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Info,
  Maximize2,
  Mic,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  X,
} from 'lucide-react'
import { LogoMark, Wordmark } from './Logo'
import { SettingsPanel } from './SettingsPanel'
import { alignSpokenToScript, findSegmentIndexForWord } from '../lib/align'
import { FONT_STACKS } from '../lib/constants'
import { formatDuration, type ParsedScript, type ScriptSegment } from '../lib/script'
import { useSpeechRecognition } from '../hooks/useSpeechRecognition'
import { useWakeLock } from '../hooks/useWakeLock'
import type { PrompterSettings, Theme } from '../types'

type PrompterMode = 'voice' | 'auto' | 'manual'

interface PrompterProps {
  script: ParsedScript
  settings: PrompterSettings
  theme: Theme
  speechSupported: boolean
  onSettingsChange: (patch: Partial<PrompterSettings>) => void
  onThemeChange: (theme: Theme) => void
  onExit: () => void
}

interface SegmentLineProps {
  segment: ScriptSegment
  index: number
  activeWord: number
  isActive: boolean
  isPast: boolean
  registerWord: (index: number, element: HTMLSpanElement | null) => void
}

const SegmentLine = memo(function SegmentLine({
  segment,
  index,
  activeWord,
  isActive,
  isPast,
  registerWord,
}: SegmentLineProps) {
  const className = [
    'prompter__line',
    isActive ? 'is-active' : isPast ? 'is-past' : 'is-future',
  ].join(' ')

  return (
    <p className={className} data-segment-index={index} aria-current={isActive ? 'true' : undefined}>
      {segment.words.map((word) => {
        const isCurrent = isActive && word.index === activeWord
        const wordClass = ['prompter__word', isCurrent ? 'is-current' : '']
          .filter(Boolean)
          .join(' ')

        return (
          <span key={word.index}>
            <span
              ref={(element) => registerWord(word.index, element)}
              className={wordClass}
              data-word-index={word.index}
            >
              {word.raw}
            </span>{' '}
          </span>
        )
      })}
    </p>
  )
})

export function Prompter({
  script,
  settings,
  theme,
  speechSupported,
  onSettingsChange,
  onThemeChange,
  onExit,
}: PrompterProps) {
  const [mode, setMode] = useState<PrompterMode>(() =>
    !settings.autoPace ? 'manual' : settings.voiceFollow && speechSupported ? 'voice' : 'auto',
  )
  const [isPlaying, setIsPlaying] = useState(settings.autoPace)
  const [activeWordIndex, setActiveWordIndexState] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [installElapsed, setInstallElapsed] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(() => Boolean(document.fullscreenElement))
  const activeWordRef = useRef(0)
  const isPlayingRef = useRef(settings.autoPace)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const wordElements = useRef(new Map<number, HTMLSpanElement>())
  const scrollRafRef = useRef<number | null>(null)
  const restartTimerRef = useRef<number | null>(null)
  const installStartedAtRef = useRef<number | null>(null)

  const lastWordIndex = Math.max(0, script.words.length - 1)
  const activeSegmentIndex = useMemo(
    () => findSegmentIndexForWord(script.segments, activeWordIndex),
    [script.segments, activeWordIndex],
  )
  const segmentIndexById = useMemo(() => {
    const map = new Map<string, number>()
    script.segments.forEach((segment, index) => map.set(segment.id, index))
    return map
  }, [script.segments])

  const setActiveWord = useCallback(
    (index: number) => {
      const next = Math.max(0, Math.min(index, lastWordIndex))
      activeWordRef.current = next
      setActiveWordIndexState(next)
    },
    [lastWordIndex],
  )

  const handleTranscript = useCallback(
    (tokens: string[]) => {
      if (!isPlayingRef.current || script.words.length === 0) return
      const alignment = alignSpokenToScript(tokens, script.words, activeWordRef.current)
      if (alignment && alignment.wordIndex > activeWordRef.current) {
        setActiveWord(alignment.wordIndex)
      }
    },
    [script.words, setActiveWord],
  )

  const speech = useSpeechRecognition({
    onTranscript: handleTranscript,
    onError: () => setIsPlaying(false),
  })
  const startSpeech = speech.start
  const stopSpeech = speech.stop
  const installOnDevice = speech.installOnDevice
  useWakeLock(true)

  useEffect(() => {
    isPlayingRef.current = isPlaying
  }, [isPlaying])

  useEffect(() => {
    if (mode !== 'voice' || !speechSupported) return
    const timer = window.setTimeout(() => {
      if (isPlayingRef.current) startSpeech()
    }, 320)
    return () => window.clearTimeout(timer)
  }, [mode, speechSupported, startSpeech])

  useEffect(() => {
    if (!isPlaying) return
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [isPlaying])

  useEffect(() => {
    if (mode !== 'auto' || !isPlaying || script.words.length === 0) return

    let frame = 0
    let lastTime = performance.now()
    let remainder = 0
    const wordDuration = 60000 / Math.max(40, settings.autoScrollWpm)

    const tick = (now: number) => {
      remainder += Math.min(now - lastTime, 500)
      lastTime = now

      while (remainder >= wordDuration) {
        remainder -= wordDuration
        const next = activeWordRef.current + 1
        if (next >= script.words.length) {
          setActiveWord(lastWordIndex)
          setIsPlaying(false)
          return
        }
        setActiveWord(next)
      }

      frame = window.requestAnimationFrame(tick)
    }

    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [mode, isPlaying, settings.autoScrollWpm, script.words.length, lastWordIndex, setActiveWord])

  const scrollToWord = useCallback((index: number, animate = true) => {
    const scroller = scrollerRef.current
    const element = wordElements.current.get(index)
    if (!scroller || !element) return

    const scrollerRect = scroller.getBoundingClientRect()
    const elementRect = element.getBoundingClientRect()
    const focusY = scroller.clientHeight * 0.4
    const target = Math.max(
      0,
      Math.min(
        scroller.scrollHeight - scroller.clientHeight,
        scroller.scrollTop + elementRect.top - scrollerRect.top - focusY + elementRect.height / 2,
      ),
    )

    if (scrollRafRef.current !== null) {
      window.cancelAnimationFrame(scrollRafRef.current)
      scrollRafRef.current = null
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!animate || reduced) {
      scroller.scrollTop = target
      return
    }

    const start = scroller.scrollTop
    const distance = target - start
    if (Math.abs(distance) < 2) return
    const duration = Math.min(560, Math.max(200, Math.abs(distance) * 0.8))
    const startTime = performance.now()

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      scroller.scrollTop = start + distance * eased
      if (progress < 1) {
        scrollRafRef.current = window.requestAnimationFrame(step)
      } else {
        scrollRafRef.current = null
      }
    }

    scrollRafRef.current = window.requestAnimationFrame(step)
  }, [])

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => scrollToWord(activeWordIndex))
    return () => window.cancelAnimationFrame(frame)
  }, [activeWordIndex, scrollToWord])

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => scrollToWord(activeWordRef.current, false))
    return () => window.cancelAnimationFrame(frame)
  }, [
    settings.fontFamily,
    settings.fontSize,
    settings.fontWeight,
    settings.lineHeight,
    settings.textAlign,
    scrollToWord,
  ])

  useEffect(() => {
    const onResize = () => scrollToWord(activeWordRef.current, false)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [scrollToWord])

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) window.cancelAnimationFrame(scrollRafRef.current)
      if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current)
    }
  }, [])

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const registerWord = useCallback((index: number, element: HTMLSpanElement | null) => {
    if (element) wordElements.current.set(index, element)
    else wordElements.current.delete(index)
  }, [])

  const togglePlay = useCallback(() => {
    if (mode === 'manual') return
    if (isPlaying) {
      setIsPlaying(false)
      if (mode === 'voice') stopSpeech()
    } else {
      setIsPlaying(true)
      if (mode === 'voice') startSpeech()
    }
  }, [isPlaying, mode, startSpeech, stopSpeech])

  const handleInstallOnDevice = useCallback(async () => {
    installStartedAtRef.current = Date.now()
    setInstallElapsed(0)
    const installed = await installOnDevice()
    installStartedAtRef.current = null
    if (installed && mode === 'voice') {
      setIsPlaying(true)
      startSpeech()
    }
  }, [installOnDevice, mode, startSpeech])

  const switchMode = useCallback(
    (nextMode: PrompterMode) => {
      if (nextMode === 'voice') {
        if (!speechSupported) return
        onSettingsChange({ autoPace: true, voiceFollow: true })
        setMode('voice')
        setIsPlaying(true)
        return
      }

      if (nextMode === 'auto') {
        onSettingsChange({ autoPace: true, voiceFollow: false })
        stopSpeech()
        setMode('auto')
        setIsPlaying(true)
        return
      }

      stopSpeech()
      onSettingsChange({ autoPace: false })
      setMode('manual')
      setIsPlaying(false)
    },
    [onSettingsChange, speechSupported, stopSpeech],
  )

  const handleSettingsChange = useCallback(
    (patch: Partial<PrompterSettings>) => {
      onSettingsChange(patch)

      if (patch.autoPace === false) {
        stopSpeech()
        setMode('manual')
        setIsPlaying(false)
        return
      }

      if (patch.autoPace === true) {
        setMode(settings.voiceFollow && speechSupported ? 'voice' : 'auto')
        setIsPlaying(true)
        return
      }

      if (patch.voiceFollow === false && mode === 'voice') {
        stopSpeech()
        setMode('auto')
        setIsPlaying(true)
        return
      }

      if (patch.voiceFollow === true && settings.autoPace && mode !== 'voice') {
        setMode('voice')
        setIsPlaying(true)
      }
    },
    [mode, onSettingsChange, settings.autoPace, settings.voiceFollow, speechSupported, stopSpeech],
  )

  const goToSegment = useCallback(
    (direction: number) => {
      if (script.segments.length === 0) return
      const target = Math.max(
        0,
        Math.min(script.segments.length - 1, activeSegmentIndex + direction),
      )
      const firstWord = script.segments[target]?.words[0]?.index ?? 0
      setActiveWord(firstWord)
    },
    [activeSegmentIndex, script.segments, setActiveWord],
  )

  const restart = useCallback(() => {
    setActiveWord(0)
    scrollerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    if (mode === 'voice') {
      stopSpeech()
      if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current)
      restartTimerRef.current = window.setTimeout(() => {
        setIsPlaying(true)
        startSpeech()
      }, 260)
    } else if (mode === 'auto') {
      setIsPlaying(true)
    } else {
      setIsPlaying(false)
    }
  }, [mode, setActiveWord, startSpeech, stopSpeech])

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined)
    } else {
      void document.documentElement.requestFullscreen().catch(() => undefined)
    }
  }, [])

  const handleExit = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
    onExit()
  }, [onExit])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key
      if (settingsOpen) {
        if (key === 'Escape') {
          event.preventDefault()
          setSettingsOpen(false)
        }
        return
      }

      if (event.metaKey || event.ctrlKey || event.altKey) return

      if (key === 'Escape') {
        event.preventDefault()
        handleExit()
        return
      }

      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, button, [contenteditable="true"]')) return

      if (key === ' ') {
        event.preventDefault()
        togglePlay()
        return
      }

      if (key === 'ArrowDown') {
        event.preventDefault()
        goToSegment(1)
        return
      }

      if (key === 'ArrowUp') {
        event.preventDefault()
        goToSegment(-1)
        return
      }

      if (key === '+' || key === '=') {
        event.preventDefault()
        onSettingsChange({ fontSize: Math.min(128, settings.fontSize + 4) })
        return
      }

      if (key === '-') {
        event.preventDefault()
        onSettingsChange({ fontSize: Math.max(32, settings.fontSize - 4) })
        return
      }

      if (key.toLowerCase() === 'f') {
        event.preventDefault()
        toggleFullscreen()
        return
      }

      if (key.toLowerCase() === 'm') {
        event.preventDefault()
        onSettingsChange({ mirror: !settings.mirror })
        return
      }

      if (key.toLowerCase() === 'r') {
        event.preventDefault()
        restart()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    goToSegment,
    handleExit,
    onSettingsChange,
    restart,
    settings.fontSize,
    settings.mirror,
    settingsOpen,
    toggleFullscreen,
    togglePlay,
  ])

  const handleContentClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement
    const word = target.closest<HTMLElement>('[data-word-index]')
    if (!word) return
    const index = Number(word.dataset.wordIndex)
    if (Number.isFinite(index)) setActiveWord(index)
  }

  const handleMicClick = () => {
    if (mode === 'voice') {
      togglePlay()
    } else {
      switchMode('voice')
    }
  }

  const heardPreview = speech.heardText.split(/\s+/).slice(-8).join(' ')
  const canInstallOnDevice =
    speech.onDeviceState === 'downloadable' ||
    speech.onDeviceState === 'downloading' ||
    speech.onDeviceState === 'error'
  const canOfferOnDevice =
    (speech.error?.code === 'network' || speech.error?.code === 'language-not-supported') &&
    canInstallOnDevice
  const installingOnDevice = speech.onDeviceState === 'installing'

  useEffect(() => {
    if (!installingOnDevice || installStartedAtRef.current === null) return
    const timer = window.setInterval(() => {
      if (installStartedAtRef.current === null) return
      setInstallElapsed(Math.floor((Date.now() - installStartedAtRef.current) / 1000))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [installingOnDevice])

  const progress =
    script.words.length > 1 ? (activeWordIndex / (script.words.length - 1)) * 100 : 0
  const isListening =
    mode === 'voice' && isPlaying && (speech.status === 'listening' || speech.status === 'starting')
  const statusLabel =
    mode === 'manual'
      ? 'Manual'
      : speech.error
        ? 'Mic off'
        : !isPlaying
          ? 'Paused'
          : mode === 'voice'
            ? isListening
              ? 'Listening'
              : 'Arming mic'
            : 'Auto pace'
  const footerStatusLabel = mode === 'manual' ? 'Arrows ↑↓' : statusLabel

  const promptStyle = {
    '--prompt-font': FONT_STACKS[settings.fontFamily],
    '--prompt-size': `${settings.fontSize}px`,
    '--prompt-weight': settings.fontWeight,
    '--prompt-leading': settings.lineHeight,
    '--prompt-align': settings.textAlign,
    '--progress': `${progress}%`,
  } as CSSProperties

  return (
    <div className="prompter" style={promptStyle}>
      <header className="prompter__top" inert={settingsOpen}>
        <div className="prompter__brand">
          <span className="brand__mark"><LogoMark /></span>
          <Wordmark />
        </div>
        <span className="prompter__take">Take <strong>01</strong></span>
        <span className="prompter__top-state" data-live={isPlaying && !speech.error}>
          <span className="status-dot" aria-hidden="true" />
          {statusLabel}
        </span>
        <time className="prompter__timer" aria-label="Elapsed time">{formatDuration(elapsed)}</time>
        <div className="prompter__actions">
          <button type="button" className="prompter__icon-btn prompter__icon-btn--restart" onClick={restart} aria-label="Restart script" title="Restart (R)">
            <RotateCcw size={15} strokeWidth={1.7} />
          </button>
          <button type="button" className="prompter__icon-btn" onClick={() => setSettingsOpen(true)} aria-label="Open controls" title="Controls">
            <Settings2 size={15} strokeWidth={1.7} />
          </button>
          <button type="button" className="prompter__icon-btn" onClick={toggleFullscreen} aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'} title="Full screen (F)">
            {isFullscreen ? <Minimize2 size={15} strokeWidth={1.7} /> : <Maximize2 size={15} strokeWidth={1.7} />}
          </button>
          <button type="button" className="prompter__icon-btn prompter__icon-btn--exit" onClick={handleExit} aria-label="Exit prompter" title="Exit (Esc)">
            <X size={16} strokeWidth={1.7} />
          </button>
        </div>
      </header>

      <main className="prompter__main" inert={settingsOpen}>
        {script.isEmpty ? (
          <div className="prompter__empty">
            <div>
              <h2>Nothing to read.</h2>
              <p>Head back to the studio and paste a script.</p>
            </div>
          </div>
        ) : (
          <div className="prompter__scroller" ref={scrollerRef} tabIndex={0} aria-label="Prompter script">
            <div
              className="prompter__content"
              data-mirror={settings.mirror}
              onClick={handleContentClick}
            >
              {script.paragraphs.map((paragraph) => (
                <div className="prompter__paragraph" key={`p-${paragraph.index}`}>
                  {paragraph.segments.map((segment) => {
                    const index = segmentIndexById.get(segment.id) ?? 0
                    const isActive = index === activeSegmentIndex
                    const isPast = index < activeSegmentIndex
                    return (
                      <SegmentLine
                        key={segment.id}
                        segment={segment}
                        index={index}
                        activeWord={isActive ? activeWordIndex : -1}
                        isActive={isActive}
                        isPast={isPast}
                        registerWord={registerWord}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        )}

        {settings.showGuide ? (
          <div className="prompter__guide" aria-hidden="true">
            <span className="prompter__guide-label">Eye line</span>
          </div>
        ) : null}

        {speech.error && mode === 'voice' ? (
          <div className="prompter__alert" role="status">
            <Info size={15} aria-hidden="true" />
            <span>
              {speech.error.message}
              {canOfferOnDevice ? ' The on-device pack removes the cloud dependency.' : ''}
            </span>
            <div className="prompter__alert-actions">
              {installingOnDevice ? (
                <span className="prompter__installing">
                  Downloading on-device speech… {formatDuration(installElapsed)}
                </span>
              ) : canOfferOnDevice ? (
                <button
                  type="button"
                  className="prompter__alert-btn prompter__alert-btn--primary"
                  onClick={() => void handleInstallOnDevice()}
                >
                  {speech.onDeviceState === 'error' ? 'Retry install' : 'Install on-device'}
                </button>
              ) : null}
              <button
                type="button"
                className="prompter__alert-btn"
                onClick={() => { setIsPlaying(true); startSpeech() }}
              >
                {speech.onDeviceState === 'available' ? 'Retry on-device' : 'Retry'}
              </button>
              <button type="button" className="prompter__alert-btn" onClick={() => switchMode('auto')}>Auto pace</button>
            </div>
          </div>
        ) : null}
      </main>

      <footer className="prompter__footer" inert={settingsOpen}>
        <span className="prompter__progress" aria-hidden="true" />
        <div className="prompter__foot-left">
          <button
            type="button"
            className="prompter__mic"
            data-listening={isListening}
            onClick={handleMicClick}
            disabled={!speechSupported}
            title={speechSupported ? undefined : 'Voice follow needs Chrome or another Chromium browser'}
            aria-label={
              !speechSupported
                ? 'Voice follow needs Chrome'
                : mode !== 'voice'
                  ? 'Switch to voice follow'
                  : isPlaying
                    ? 'Pause voice follow'
                    : 'Start voice follow'
            }
          >
            <Mic size={16} strokeWidth={1.7} />
          </button>
          <div className="prompter__mic-copy">
            <div className="prompter__mic-label">
              {mode === 'voice' ? 'Voice follow' : mode === 'auto' ? 'Auto pace' : 'Manual'}
              <span className="label">{footerStatusLabel}</span>
              {speech.engine ? (
                <button
                  type="button"
                  className="prompter__engine"
                  data-downloadable={speech.engine === 'cloud' && canInstallOnDevice}
                  onClick={() => setSettingsOpen(true)}
                  title="Speech engine settings"
                  aria-label="Open speech engine settings"
                >
                  {speech.engine === 'on-device' ? 'local' : 'cloud'}
                </button>
              ) : null}
            </div>
            <div className="prompter__heard">
              {mode === 'manual'
                ? 'Use ↑ / ↓ to move the script'
                : mode === 'voice'
                  ? heardPreview
                    ? `“${heardPreview}”`
                    : speech.error
                      ? speech.error.code === 'network'
                        ? 'Speech service offline'
                        : 'Microphone unavailable'
                      : 'Say a line to take the cue'
                  : `${settings.autoScrollWpm} wpm · ${isPlaying ? 'scrolling' : 'holding'}`}
            </div>
          </div>
        </div>

        <div className="prompter__transport">
          <button type="button" className="transport-btn" onClick={() => goToSegment(-1)} aria-label="Previous line">
            <ChevronLeft size={17} strokeWidth={1.7} />
          </button>
          <button
            type="button"
            className="transport-btn transport-btn--play"
            onClick={togglePlay}
            disabled={mode === 'manual'}
            aria-label={mode === 'manual' ? 'Manual mode — use the arrow keys' : isPlaying ? 'Pause' : 'Play'}
          >
            {mode === 'manual' ? (
              <ArrowUpDown size={17} strokeWidth={1.8} />
            ) : isPlaying ? (
              <Pause size={17} strokeWidth={1.8} />
            ) : (
              <Play size={17} strokeWidth={1.8} />
            )}
          </button>
          <button type="button" className="transport-btn" onClick={() => goToSegment(1)} aria-label="Next line">
            <ChevronRight size={17} strokeWidth={1.7} />
          </button>
        </div>

        <div className="prompter__foot-right">
          <span className="prompter__meta">
            <strong>{activeSegmentIndex + 1}</strong> / {script.segments.length} lines
            <br />
            {Math.round(progress)}% read
          </span>
          <button type="button" className="prompter__settings-button" onClick={() => setSettingsOpen(true)}>
            <Settings2 size={13} strokeWidth={1.7} />
            Controls
          </button>
        </div>
      </footer>

      <SettingsPanel
        open={settingsOpen}
        settings={settings}
        theme={theme}
        onChange={handleSettingsChange}
        onThemeChange={onThemeChange}
        voiceSupported={speechSupported}
        onClose={() => setSettingsOpen(false)}
        onExit={handleExit}
        onDeviceState={speech.onDeviceState}
        engine={speech.engine}
        language={speech.language}
        installElapsed={installElapsed}
        onInstallOnDevice={() => void handleInstallOnDevice()}
      />
    </div>
  )
}
