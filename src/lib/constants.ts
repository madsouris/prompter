import type { PrompterSettings, Theme } from '../types'

export const SAMPLE_SCRIPT = `Good evening. The room is yours.

This is Prompter, a quiet instrument for saying the thing you came to say. No accounts, no uploads, no second screen. Your script stays in this browser, and your voice moves the page.

Start anywhere. Type or paste your script. Then press start prompter, allow the microphone, and read. If you lose your place, it will find you.

Take a breath. Look up. The words will wait.`

export const DEFAULT_SETTINGS: PrompterSettings = {
  fontFamily: 'serif',
  fontSize: 64,
  fontWeight: 450,
  lineHeight: 1.24,
  textAlign: 'left',
  smartLineBreaks: true,
  maxLineWords: 20,
  showGuide: true,
  mirror: false,
  autoScrollWpm: 150,
  autoPace: true,
  voiceFollow: true,
}

export const FONT_STACKS = {
  serif: '"Newsreader Variable", Georgia, serif',
  sans: '"Archivo Variable", "Helvetica Neue", sans-serif',
  mono: '"Spline Sans Mono Variable", "SFMono-Regular", monospace',
} as const

export const FONT_LABELS = {
  serif: 'Serif',
  sans: 'Sans',
  mono: 'Mono',
} as const

export const THEME_STORAGE_KEY = 'prompter:v1'

export function systemTheme(): Theme {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}
