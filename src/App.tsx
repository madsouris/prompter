import { useEffect, useMemo, useRef, useState } from 'react'
import { Info } from 'lucide-react'
import { Glass } from 'glisse'
import { DEFAULT_SETTINGS, SAMPLE_SCRIPT } from './lib/constants'
import { parseScript } from './lib/script'
import { loadState, saveState as persistState, preferredTheme } from './lib/storage'
import { speechIsSupported } from './lib/speech'
import { useHashRoute } from './hooks/useHashRoute'
import { Privacy } from './components/Privacy'
import { Prompter } from './components/Prompter'
import { Studio, type SaveState } from './components/Studio'
import type { PrompterSettings, Theme } from './types'

type View = 'studio' | 'prompter'

function App() {
  const [initial] = useState(() => loadState())
  const [text, setText] = useState(() => initial.state?.script ?? SAMPLE_SCRIPT)
  const [settings, setSettings] = useState<PrompterSettings>(() => initial.state?.settings ?? DEFAULT_SETTINGS)
  const [theme, setTheme] = useState<Theme>(() => initial.state?.theme ?? preferredTheme())
  const [view, setView] = useState<View>('studio')
  const route = useHashRoute()
  const [saveStatus, setSaveStatus] = useState<SaveState>('saved')
  const [notice, setNotice] = useState<string | null>(null)
  const editorRef = useRef<HTMLTextAreaElement>(null)
  const speechSupported = useMemo(() => speechIsSupported(), [])

  const parsed = useMemo(
    () =>
      parseScript(text, {
        smartLineBreaks: settings.smartLineBreaks,
        maxLineWords: settings.maxLineWords,
      }),
    [text, settings.smartLineBreaks, settings.maxLineWords],
  )

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#131a10' : '#f2f5ec')
  }, [theme])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const ok = persistState({ version: 1, script: text, theme, settings })
      setSaveStatus(ok ? 'saved' : 'error')
    }, 320)
    return () => window.clearTimeout(timer)
  }, [text, theme, settings])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 4200)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    if (route === '#privacy' && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined)
    }
  }, [route])

  const updateSettings = (patch: Partial<PrompterSettings>) => {
    setSettings((current) => ({ ...current, ...patch }))
  }

  const handlePaste = async () => {
    if (!navigator.clipboard?.readText) {
      editorRef.current?.focus()
      setNotice('Use ⌘V or Ctrl+V to paste into the editor.')
      return
    }

    try {
      const clipboard = await navigator.clipboard.readText()
      if (!clipboard.trim()) {
        editorRef.current?.focus()
        setNotice('The clipboard is empty. Copy a script first.')
        return
      }
      setText((current) => (current.trim() ? `${current.trimEnd()}\n\n${clipboard.trim()}` : clipboard))
      setNotice('Pasted into your script.')
    } catch {
      editorRef.current?.focus()
      setNotice('Clipboard access was blocked. Use ⌘V or Ctrl+V in the editor.')
    }
  }

  const handleImportFile = async (file: File) => {
    if (file.size > 2_000_000) {
      setNotice('That file is too large. Keep scripts under 2 MB.')
      return
    }

    try {
      const content = await file.text()
      setText(content)
      setNotice(`Opened ${file.name}.`)
      window.requestAnimationFrame(() => editorRef.current?.focus())
    } catch {
      setNotice('That file could not be read. Try a plain text file.')
    }
  }

  const handleExport = () => {
    if (!text.trim()) return
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'prompter-script.txt'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    setNotice('Script downloaded.')
  }

  const handleClear = () => {
    setText('')
    setNotice('Script cleared. Your old copy is gone from this browser.')
  }

  const handleStart = () => {
    if (parsed.isEmpty) return
    if (document.fullscreenEnabled) {
      void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined)
    }
    setView('prompter')
  }

  const handleExit = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
    setView('studio')
    window.setTimeout(() => editorRef.current?.focus(), 80)
  }

  if (route === '#privacy') {
    return (
      <>
        <div className="app-backdrop" data-glisse-backdrop="" aria-hidden="true" />
        <Privacy
          theme={theme}
          onThemeChange={setTheme}
          onBack={() => { window.location.hash = '' }}
        />
      </>
    )
  }

  if (view === 'prompter') {
    return (
      <Prompter
        script={parsed}
        settings={settings}
        theme={theme}
        speechSupported={speechSupported}
        onSettingsChange={updateSettings}
        onThemeChange={setTheme}
        onExit={handleExit}
      />
    )
  }

  return (
    <>
      <div className="app-backdrop" data-glisse-backdrop="" aria-hidden="true" />
      <Studio
        text={text}
        parsed={parsed}
        settings={settings}
        theme={theme}
        saveState={saveStatus}
        speechSupported={speechSupported}
        editorRef={editorRef}
        onTextChange={setText}
        onSettingsChange={updateSettings}
        onThemeChange={setTheme}
        onStart={handleStart}
        onPaste={() => void handlePaste()}
        onExport={handleExport}
        onClear={handleClear}
        onLoadSample={() => {
          setText(SAMPLE_SCRIPT)
          setNotice('Sample loaded. Make it yours.')
        }}
        onImportFile={(file) => void handleImportFile(file)}
      />
      {notice ? (
        <Glass className="notice" style={{ borderRadius: 16 }} role="status" aria-live="polite">
          <Info size={14} aria-hidden="true" />
          <span>{notice}</span>
        </Glass>
      ) : null}
    </>
  )
}

export default App
