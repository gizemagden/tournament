import { useRef } from 'react'
import type { BracketDefinition } from '../types/bracket'
import type { ThemeMode } from '../types/theme'
import { useTournamentEngine } from '../hooks/useTournamentEngine'

interface BracketCanvasProps {
  bracket: BracketDefinition
  themeMode: ThemeMode
  onChampion?: (team: string) => void
}

export function BracketCanvas({ bracket, themeMode, onChampion }: BracketCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null)

  useTournamentEngine(hostRef, bracket, { themeMode, onChampion })

  return <div ref={hostRef} className="tournament-canvas-host" />
}
