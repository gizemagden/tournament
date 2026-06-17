import type { BracketDefinition } from '@/features/tournament/types/bracket'
import type { PixiTheme, ThemeMode } from '@/features/tournament/types/theme'

export const THEME_STORAGE_KEY = 'tournament-theme'

export function getStoredThemeMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    /* ignore */
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

export function persistThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode)
  } catch {
    /* ignore */
  }
}

export function applyCssTheme(mode: ThemeMode): void {
  document.documentElement.dataset.theme = mode
}

export function getPixiTheme(mode: ThemeMode): PixiTheme {
  if (mode === 'light') {
    return {
      bg: 0xf8fafc,
      primary: 0x4f46e5,
      accent: 0x06b6d4,
      pink: 0x6366f1,
      cardFill: 0xffffff,
      cardStroke: 0xe2e8f0,
      text: 0x0f172a,
      textDim: 0x64748b,
      connectorDim: 0xe2e8f0,
      connectorBright: 0x4f46e5,
      grid: 0xcbd5e1,
    }
  }

  return {
    bg: 0x0f1729,
    primary: 0x818cf8,
    accent: 0x22d3ee,
    pink: 0x818cf8,
    cardFill: 0x151d2e,
    cardStroke: 0x334155,
    text: 0xf1f5f9,
    textDim: 0x94a3b8,
    connectorDim: 0x1e293b,
    connectorBright: 0x818cf8,
    grid: 0x334155,
  }
}

export function getConfettiColors(mode: ThemeMode): number[] {
  if (mode === 'light') {
    return [0x4f46e5, 0x06b6d4, 0x10b981, 0xffffff]
  }
  return [0x818cf8, 0x22d3ee, 0x34d399, 0xf1f5f9]
}

export function cloneBracketWithTheme(
  data: BracketDefinition,
  mode: ThemeMode,
): BracketDefinition {
  const copy = structuredClone(data)
  copy.theme = getPixiTheme(mode)
  return copy
}

export const DEFAULT_PIXI_THEME: PixiTheme = getPixiTheme('dark')
