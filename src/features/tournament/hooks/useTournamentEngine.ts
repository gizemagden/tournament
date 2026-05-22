import { useEffect, useRef, type RefObject } from 'react'
import { cloneBracketWithTheme } from '@/lib/theme'
import type { BracketDefinition } from '../types/bracket'
import type { ThemeMode } from '../types/theme'
import { TournamentEngine } from '../engine/TournamentEngine'

export interface UseTournamentEngineOptions {
  themeMode: ThemeMode
  onChampion?: (team: string) => void
}

/**
 * Single React ↔ Pixi bridge. Owns engine lifecycle (mount, theme, teardown).
 */
export function useTournamentEngine(
  hostRef: RefObject<HTMLDivElement | null>,
  bracket: BracketDefinition,
  options: UseTournamentEngineOptions,
): void {
  const engineRef = useRef<TournamentEngine | null>(null)
  const onChampionRef = useRef(options.onChampion)
  onChampionRef.current = options.onChampion

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const data = cloneBracketWithTheme(bracket, options.themeMode)
    const engine = new TournamentEngine(host, data, {
      themeMode: options.themeMode,
      onChampion: (payload) => onChampionRef.current?.(payload.team),
    })

    engineRef.current = engine
    void engine.init().then(() => {
      if (engineRef.current === engine) {
        engine.applyTheme(options.themeMode)
      }
    })

    return () => {
      engine.destroy()
      engineRef.current = null
    }
    // Bracket definition is a stable module constant.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hostRef])

  useEffect(() => {
    const engine = engineRef.current
    if (engine?.isReady()) {
      engine.applyTheme(options.themeMode)
    }
  }, [options.themeMode])
}
