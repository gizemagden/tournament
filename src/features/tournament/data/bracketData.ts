import type { BracketDefinition } from "../types/bracket";

export const LEAGUE_BRACKET: BracketDefinition = {
  name: "Best League",
  theme: null,
  rounds: [
    {
      id: "r16",
      label: "Round of 16",
      matches: [
        {
          id: "r16-0",
          teamA: "BOSPHORUS SC",
          teamB: "ANKARA CORE FC",
          score: { a: null, b: null },
          winner: null,
        },
        {
          id: "r16-1",
          teamA: "EFES SK",
          teamB: "BOLU SK",
          score: { a: null, b: null },
          winner: null,
        },
        {
          id: "r16-2",
          teamA: "GALATA FK",
          teamB: "PAMUKKALE FK",
          score: { a: null, b: null },
          winner: null,
        },
        {
          id: "r16-3",
          teamA: "ULUDAG FK",
          teamB: "SUMELA FK",
          score: { a: null, b: null },
          winner: null,
        },
        {
          id: "r16-4",
          teamA: "TRUVA SK",
          teamB: "ASPENDOS FK",
          score: { a: null, b: null },
          winner: null,
        },
        {
          id: "r16-5",
          teamA: "NEMRUT",
          teamB: "GÖBEKLİTEPE SK",
          score: { a: null, b: null },
          winner: null,
        },
        {
          id: "r16-6",
          teamA: "TRAKYA FK",
          teamB: "EGE FK",
          score: { a: null, b: null },
          winner: null,
        },
        {
          id: "r16-7",
          teamA: "EDIRNE FK",
          teamB: "LIKYA FK",
          score: { a: null, b: null },
          winner: null,
        },
      ],
    },
    {
      id: "qf",
      label: "Quarter-finals",
      matches: [
        {
          id: "qf-0",
          teamA: null,
          teamB: null,
          score: { a: null, b: null },
          winner: null,
        },
        {
          id: "qf-1",
          teamA: null,
          teamB: null,
          score: { a: null, b: null },
          winner: null,
        },
        {
          id: "qf-2",
          teamA: null,
          teamB: null,
          score: { a: null, b: null },
          winner: null,
        },
        {
          id: "qf-3",
          teamA: null,
          teamB: null,
          score: { a: null, b: null },
          winner: null,
        },
      ],
    },
    {
      id: "sf",
      label: "Semi-finals",
      matches: [
        {
          id: "sf-0",
          teamA: null,
          teamB: null,
          score: { a: null, b: null },
          winner: null,
        },
        {
          id: "sf-1",
          teamA: null,
          teamB: null,
          score: { a: null, b: null },
          winner: null,
        },
      ],
    },
    {
      id: "final",
      label: "Final",
      matches: [
        {
          id: "f-0",
          teamA: null,
          teamB: null,
          score: { a: null, b: null },
          winner: null,
        },
      ],
    },
  ],
};
