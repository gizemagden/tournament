import type { ThemeMode } from "@/features/tournament/types/theme";

export const THEME_STORAGE_KEY = "tournament-theme";

export function getStoredThemeMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    /* ignore */
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function persistThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    /* ignore */
  }
}

export function applyCssTheme(mode: ThemeMode): void {
  document.documentElement.dataset.theme = mode;
}
