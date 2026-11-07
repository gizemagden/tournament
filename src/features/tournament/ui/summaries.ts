import type { Format, Tournament, TournamentConfig } from "../model/types.ts";

/* Plain-text summaries shown in headers, tabs and buttons. */

export type Tab = "main" | "final" | "schedule";

const MAIN_TAB_LABEL: Record<Format, string> = {
  single: "Bracket",
  double: "Bracket",
  groups: "Groups & bracket",
  swiss: "Rounds & table",
  roundrobin: "Table & fixtures",
};

export function viewTabs(t: Tournament): Array<{ id: Tab; label: string }> {
  const { format, topTwoFinal } = t.config;
  const hasFinal = (format === "roundrobin" || format === "swiss") && topTwoFinal;
  return [
    { id: "main", label: MAIN_TAB_LABEL[format] },
    ...(hasFinal ? [{ id: "final" as const, label: "Final" }] : []),
    { id: "schedule", label: "Schedule" },
  ];
}

export function plural(n: number, word: string, suffix = "s"): string {
  return `${n} ${word}${n === 1 ? "" : suffix}`;
}

function formatDetail(t: Tournament, isComplete: boolean, progress: { played: number; total: number }): string {
  const { config } = t;
  switch (config.format) {
    case "double":
      return "out after 2 losses";
    case "groups":
      return `${config.groupCount} groups · top ${config.advance} advance`;
    case "swiss":
      return `${config.swissRounds} rounds · nobody is knocked out`;
    case "roundrobin": {
      const rounds = Math.max(...t.matches.filter((m) => m.section === "LEAGUE").map((m) => m.round + 1));
      const { w, d, l } = config.points;
      return `${rounds} rounds · Win ${w}, Draw ${d}, Loss ${l}`;
    }
    default:
      return isComplete ? "complete" : `${progress.played} of ${progress.total} played`;
  }
}

/** One-line subtitle under the tournament name. */
export function tournamentMeta(
  t: Tournament,
  isComplete: boolean,
  progress: { played: number; total: number },
): string {
  const { schedule } = t;
  return [
    `${t.teams.length} teams`,
    formatDetail(t, isComplete, progress),
    schedule.enabled ? `${plural(schedule.pitches, "pitch", "es")} · starts ${schedule.start}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

const TIE_SUMMARY = { pens: "pens", et: "extra time", pick: "pick winner" } as const;

/** Collapsed summary of the "Advanced" settings. */
export function advancedSummary(format: Format, config: TournamentConfig): string {
  if (format === "single") {
    const byes = config.byesTo === "top" ? "top seeds" : "random";
    return `Bo${config.boEarly} · byes to ${byes} · ${TIE_SUMMARY[config.ties]}`;
  }
  if (format === "double") return `Early Bo${config.boEarly} · finals Bo${config.boFinal}`;
  const { w, d, l } = config.points;
  const first = config.tiebreakers[0] === "opp" ? "opp. pts first" : "GD first";
  return `W${w} D${d} L${l} · ${first}`;
}

export function createButtonLabel(opts: { blocking: boolean; invalidGroups: boolean; noTeams: boolean }): string {
  if (!opts.blocking) return "Create tournament";
  if (opts.invalidGroups) return "Fix the group count to continue";
  if (opts.noTeams) return "Add teams to continue";
  return "Fix the problems to continue";
}

interface SaveLabelInput {
  kind: "swiss" | "series" | "draw-allowed" | "knockout";
  aName: string;
  bName: string;
  /** series: wins so far and wins needed */
  series?: { a: number; b: number; need: number };
  /** knockout: current score and the chosen tie winner */
  score?: { a: number; b: number; tieWinner: "a" | "b" | null };
}

/** Text of the primary button in the score dialog. */
export function scoreSaveLabel({ kind, aName, bName, series, score }: SaveLabelInput): string {
  if (kind === "swiss") return "Save result";
  if (kind === "series" && series) {
    if (series.a >= series.need) return `Save — ${aName} win the series`;
    if (series.b >= series.need) return `Save — ${bName} win the series`;
    return "Save series";
  }
  if (!score) return "Save result";
  const level = score.a === score.b;
  if (kind === "draw-allowed") return level ? "Save draw" : "Save result";
  if (!level) return `Save — ${score.a > score.b ? aName : bName} win`;
  if (!score.tieWinner) return "Pick a winner";
  return `Save — ${score.tieWinner === "a" ? aName : bName} win`;
}

/** "won the final 2–1 against X", or a table-based phrase when there was no final. */
export function championLine(final: { winnerScore: string } | null, runnerUp: string | null): string {
  if (!final) return "topped the table";
  return `won the final ${final.winnerScore}${runnerUp ? ` against ${runnerUp}` : ""}`;
}

export function podiumLabel(first: string, second: string | null, third: string | null): string {
  return `Podium: 1st ${first}${second ? `, 2nd ${second}` : ""}${third ? `, 3rd ${third}` : ""}`;
}

export function csvImportMessage(added: number, fileName: string, skipped: number): string {
  const skippedText = skipped ? ` · ${plural(skipped, "duplicate")} skipped` : "";
  return `${plural(added, "team")} added from ${fileName}${skippedText}.`;
}

/** Explains how many byes a knockout bracket of `teams` needs. */
export function byeExplanation(teams: number, bracketSize: number): string {
  const byes = bracketSize - teams;
  if (byes === 0) return `${teams} is a full bracket — every team plays in round 1.`;
  return (
    `${teams} teams fill a ${bracketSize}-slot bracket, so ${plural(byes, "bye")} are added: ` +
    `the top ${plural(byes, "seed")} skip round 1.`
  );
}
