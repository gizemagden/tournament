import { useCallback, useEffect, useState } from "react";
import { applyCssTheme, getStoredThemeMode, persistThemeMode } from "@/lib/theme";
import type { ThemeMode } from "../types/theme";

export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const stored = getStoredThemeMode();
    applyCssTheme(stored);
    return stored;
  });

  useEffect(() => {
    applyCssTheme(mode);
    persistThemeMode(mode);
  }, [mode]);

  const toggle = useCallback(() => {
    setMode((current) => (current === "dark" ? "light" : "dark"));
  }, []);

  return { mode, setMode, toggle };
}
