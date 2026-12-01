export type Theme = 'light' | 'dark'

export type ReadingFont = 'serif' | 'sans' | 'mono'

export type TextAlign = 'left' | 'center'

export interface PrompterSettings {
  fontFamily: ReadingFont
  fontSize: number
  fontWeight: number
  lineHeight: number
  textAlign: TextAlign
  smartLineBreaks: boolean
  maxLineWords: number
  showGuide: boolean
  mirror: boolean
  autoScrollWpm: number
  autoPace: boolean
  voiceFollow: boolean
}

export interface PersistedState {
  version: 1
  script: string
  theme: Theme
  settings: PrompterSettings
}

export interface SpeechError {
  code: string
  message: string
}
