import type { BracketDefinition } from "../types/bracket";

export interface FirstRoundMatchInput {
  teamA: string;
  teamB: string;
}

const EMPTY_SCORE = { a: null, b: null } as const;

function emptyMatch(id: string) {
  return {
    id,
    teamA: null,
    teamB: null,
    score: { ...EMPTY_SCORE },
    winner: null,
  };
}

export function buildBracket(
  name: string,
  firstRoundMatches: FirstRoundMatchInput[],
): BracketDefinition {
  return {
    name,
    theme: null,
    rounds: [
      {
        id: "r16",
        label: "Round of 16",
        matches: firstRoundMatches.map((match, index) => ({
          id: `r16-${index}`,
          teamA: match.teamA.trim(),
          teamB: match.teamB.trim(),
          score: { ...EMPTY_SCORE },
          winner: null,
        })),
      },
      {
        id: "qf",
        label: "Quarter-finals",
        matches: Array.from({ length: 4 }, (_, index) => emptyMatch(`qf-${index}`)),
      },
      {
        id: "sf",
        label: "Semi-finals",
        matches: Array.from({ length: 2 }, (_, index) => emptyMatch(`sf-${index}`)),
      },
      {
        id: "final",
        label: "Final",
        matches: [emptyMatch("f-0")],
      },
    ],
  };
}

export function getFirstRoundMatchesFromBracket(
  bracket: BracketDefinition,
): FirstRoundMatchInput[] {
  const firstRound = bracket.rounds[0];
  if (!firstRound) return [];

  return firstRound.matches.map((match) => ({
    teamA: match.teamA ?? "",
    teamB: match.teamB ?? "",
  }));
}
