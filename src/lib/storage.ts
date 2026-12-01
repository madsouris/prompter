import { DEFAULT_SETTINGS, THEME_STORAGE_KEY, systemTheme } from './constants'
import type { PersistedState, PrompterSettings, Theme } from '../types'

export interface LoadedState {
  state: PersistedState | null
  wasStored: boolean
}

export function loadState(): LoadedState {
  if (typeof window === 'undefined') return { state: null, wasStored: false }

  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (!raw) return { state: null, wasStored: false }

    const parsed = JSON.parse(raw) as Partial<PersistedState>
    if (!parsed || typeof parsed !== 'object') return { state: null, wasStored: false }

    const settings: PrompterSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings ?? {}),
    }

    return {
      state: {
        version: 1,
        script: typeof parsed.script === 'string' ? parsed.script : '',
        theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : systemTheme(),
        settings,
      },
      wasStored: true,
    }
  } catch {
    return { state: null, wasStored: false }
  }
}

export function saveState(state: PersistedState): boolean {
  if (typeof window === 'undefined') return false

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function preferredTheme(): Theme {
  return systemTheme()
}
