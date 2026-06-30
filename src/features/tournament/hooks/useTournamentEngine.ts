import { useCallback, useEffect, useRef, type RefObject } from "react";
import { cloneBracketWithTheme } from "@/lib/theme";
import type { BracketDefinition } from "../types/bracket";
import type { ScoreRequest } from "../types/engine";
import type { ThemeMode } from "../types/theme";
import { TournamentEngine } from "../engine/TournamentEngine";

export interface UseTournamentEngineOptions {
  themeMode: ThemeMode;
  onChampion?: (team: string) => void;
  onBracketChange?: (bracket: BracketDefinition) => void;
  onRequestScore?: (req: ScoreRequest) => void;
  readOnly?: boolean;
}

export interface UseTournamentEngineResult {
  submitScore: (
    roundIdx: number,
    matchIdx: number,
    scoreA: number,
    scoreB: number,
  ) => void;
}

/**
 * Single React ↔ Pixi bridge. Owns engine lifecycle (mount, theme, teardown).
 */
export function useTournamentEngine(
  hostRef: RefObject<HTMLDivElement | null>,
  bracket: BracketDefinition,
  options: UseTournamentEngineOptions,
): UseTournamentEngineResult {
  const engineRef = useRef<TournamentEngine | null>(null);
  const onChampionRef = useRef(options.onChampion);
  const onBracketChangeRef = useRef(options.onBracketChange);
  const onRequestScoreRef = useRef(options.onRequestScore);
  onChampionRef.current = options.onChampion;
  onBracketChangeRef.current = options.onBracketChange;
  onRequestScoreRef.current = options.onRequestScore;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const data = cloneBracketWithTheme(bracket, options.themeMode);
    const engine = new TournamentEngine(host, data, {
      themeMode: options.themeMode,
      onChampion: (payload) => onChampionRef.current?.(payload.team),
      onBracketChange: (nextBracket) =>
        onBracketChangeRef.current?.(nextBracket),
      onRequestScore: (req) => onRequestScoreRef.current?.(req),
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

  const submitScore = useCallback(
    (roundIdx: number, matchIdx: number, scoreA: number, scoreB: number) => {
      engineRef.current?.submitScore(roundIdx, matchIdx, scoreA, scoreB);
    },
    [],
  );

  return { submitScore };
}
