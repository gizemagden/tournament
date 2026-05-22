import type { MatchCard } from '../engine/MatchCard'
import type { TeamSide } from './bracket'

export interface ChampionPayload {
  team: string
  roundIdx: number
  matchIdx: number
  side: TeamSide
  card: MatchCard
}

export interface TournamentEngineOptions {
  themeMode: import('./theme').ThemeMode
  onChampion?: (payload: ChampionPayload) => void
}
