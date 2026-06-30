import { useEffect, useRef, type RefObject } from "react";
import { cloneBracketWithTheme } from "@/lib/theme";
import type { BracketDefinition } from "../types/bracket";
import type { ThemeMode } from "../types/theme";
import { TournamentEngine } from "../engine/TournamentEngine";

export interface UseTournamentEngineOptions {
  themeMode: ThemeMode;
  onChampion?: (team: string) => void;
  onBracketChange?: (bracket: BracketDefinition) => void;
  readOnly?: boolean;
}

/**
 * Single React ↔ Pixi bridge. Owns engine lifecycle (mount, theme, teardown).
 */
export function useTournamentEngine(
  hostRef: RefObject<HTMLDivElement | null>,
  bracket: BracketDefinition,
  options: UseTournamentEngineOptions,
): void {
  const engineRef = useRef<TournamentEngine | null>(null);
  const onChampionRef = useRef(options.onChampion);
  const onBracketChangeRef = useRef(options.onBracketChange);
  onChampionRef.current = options.onChampion;
  onBracketChangeRef.current = options.onBracketChange;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const data = cloneBracketWithTheme(bracket, options.themeMode);
    const engine = new TournamentEngine(host, data, {
      themeMode: options.themeMode,
      onChampion: (payload) => onChampionRef.current?.(payload.team),
      onBracketChange: (nextBracket) =>
        onBracketChangeRef.current?.(nextBracket),
      readOnly: options.readOnly,
    });

    engineRef.current = engine;
    void engine.init().then(() => {
      if (engineRef.current === engine) {
        engine.applyTheme(options.themeMode);
      }
    });

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [hostRef, bracket, options.readOnly]);

  useEffect(() => {
    const engine = engineRef.current;
    if (engine?.isReady()) {
      engine.applyTheme(options.themeMode);
    }
  }, [options.themeMode]);
}
