import type { PixiTheme } from './theme'

export type TeamSide = 'A' | 'B'

export interface MatchScore {
  a: number | null
  b: number | null
}

export interface BracketMatch {
  id: string
  teamA: string | null
  teamB: string | null
  score: MatchScore
  winner: string | null
}

export interface BracketRound {
  id: string
  label: string
  matches: BracketMatch[]
}

export interface BracketDefinition {
  name: string
  theme: PixiTheme | null
  rounds: BracketRound[]
}
