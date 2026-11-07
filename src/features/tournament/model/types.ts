export type Format = "single" | "double" | "roundrobin" | "groups" | "swiss";

export type SeedingMode = "random" | "manual" | "ranking";
export type TieRule = "gd" | "gf" | "h2h" | "opp";
export type TieBreakKind = "pens" | "et" | "pick";

export interface Team {
  name: string;
  rating?: number;
}

/** Where one side of a match comes from. */
export type Src =
  | { t: "team"; name: string }
  | { t: "bye" }
  | { t: "W"; m: string }
  | { t: "L"; m: string }
  /** one of the two participants of another match (grand final reset) */
  | { t: "P"; m: string; s: "a" | "b" }
  /** nth place (1-based) of the league table, once the league is complete. */
  | { t: "rank"; n: number };

export type Section =
  | "main" // single elimination
  | "W" // winners bracket
  | "L" // losers bracket
  | "GF" // grand final
  | "RS" // grand final reset
  | "3RD" // third place
  | "LEAGUE" // round-robin fixtures
  | "GROUP" // group stage fixtures
  | "PLAYOFF" // tie-break play-off inside a group
  | "SWISS"
  | "FINAL"; // final after a league / swiss

export interface Result {
  a: number | null;
  b: number | null;
  /** a / b won, d drawn */
  w: "a" | "b" | "d";
  how?: TieBreakKind;
  /** penalty shoot-out score */
  pa?: number;
  pb?: number;
  /** series: score of each game */
  games?: Array<[number, number]>;
}

export interface Match {
  id: string;
  section: Section;
  /** 0-based round within the section */
  round: number;
  label: string;
  a: Src;
  b: Src;
  bestOf: number;
  /** group id for GROUP / PLAYOFF matches */
  group?: string;
  res: Result | null;
  /** score while the match is in progress */
  live?: { a: number; b: number; games?: Array<[number, number]> } | null;
}

export interface TournamentConfig {
  format: Format;
  seeding: SeedingMode;
  thirdPlace: boolean;
  /** de: play one more match if losers-bracket team wins the grand final */
  bracketReset: boolean;
  byesTo: "top" | "random";
  boEarly: number;
  boFinal: number;
  ties: "pens" | "et" | "pick";
  groupCount: number;
  advance: number;
  wildcards: number;
  swissRounds: number;
  homeAway: boolean;
  topTwoFinal: boolean;
  points: { w: number; d: number; l: number };
  tiebreakers: TieRule[];
}

export interface ScheduleConfig {
  enabled: boolean;
  pitches: number;
  start: string; // HH:MM
  slotMin: number;
}

export interface Tournament {
  v: 2;
  id: string;
  name: string;
  created: number;
  teams: Team[]; // in seed order
  config: TournamentConfig;
  schedule: ScheduleConfig;
  matches: Match[];
  /** group id -> team names */
  groups?: Record<string, string[]>;
  /** names ordered by organizer decision, used as the last tiebreak */
  manualOrder?: Record<string, string[]>;
  /** groups: has the knockout been generated */
  knockoutBuilt?: boolean;
  /** swiss: rounds generated so far */
  swissRound?: number;
  /** swiss: who sat out which round (counts as a win) */
  byes?: Array<{ name: string; round: number }>;
}

export type Side = { k: "team"; name: string; seed: number | null } | { k: "bye" } | { k: "tbd"; label: string };

export interface Resolved {
  a: Side;
  b: Side;
  /** exactly one side is a bye: the other advances automatically */
  isBye: boolean;
  winner: Side | null;
  loser: Side | null;
  played: boolean;
  ready: boolean;
}

export interface StandRow {
  name: string;
  seed: number;
  p: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
  opp: number;
  form: Array<"W" | "D" | "L">;
  rank: number;
  /** level on points with a neighbour but separated by a tiebreaker */
  tiedPts: boolean;
  /** still level after every tiebreaker */
  unresolved: boolean;
}
