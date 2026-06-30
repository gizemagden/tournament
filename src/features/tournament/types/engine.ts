import type { MatchCard } from "../engine/MatchCard";
import type { TeamSide } from "./bracket";
import type { BracketDefinition } from "./bracket";

export interface ChampionPayload {
  team: string;
  roundIdx: number;
  matchIdx: number;
  side: TeamSide;
  card: MatchCard;
}

export interface ScoreRequest {
  roundIdx: number;
  matchIdx: number;
  side: TeamSide;
  teamA: string | null;
  teamB: string | null;
}

export interface TournamentEngineOptions {
  themeMode: import("./theme").ThemeMode;
  onChampion?: (payload: ChampionPayload) => void;
  onBracketChange?: (bracket: BracketDefinition) => void;
  onRequestScore?: (req: ScoreRequest) => void;
  readOnly?: boolean;
}
