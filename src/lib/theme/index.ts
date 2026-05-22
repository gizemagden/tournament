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
      bg: 0xfff5fa,
      primary: 0xa63d79,
      accent: 0x7a8f00,
      pink: 0xa63d79,
      cardFill: 0xffffff,
      cardStroke: 0xffb0dd,
      text: 0x3d1f30,
      textDim: 0x9a7a8a,
      connectorDim: 0xe8d0dc,
      connectorBright: 0xa63d79,
      grid: 0xa63d79,
    }
  }

  return {
    bg: 0x1a0f16,
    primary: 0xffb0dd,
    accent: 0xeeff59,
    pink: 0xffb0dd,
    cardFill: 0x26121f,
    cardStroke: 0xa63d79,
    text: 0xfff5fa,
    textDim: 0x9a7088,
    connectorDim: 0x4a3040,
    connectorBright: 0xeeff59,
    grid: 0xffb0dd,
  }
}

export function getConfettiColors(mode: ThemeMode): number[] {
  if (mode === 'light') {
    return [0xa63d79, 0xeeff59, 0xffb0dd, 0xffffff]
  }
  return [0xa63d79, 0xeeff59, 0xffb0dd, 0xfff5fa]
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
