import type { GroupCheck } from "../../model/core.ts";
import type { TournamentConfig } from "../../model/types.ts";
import { changeFormat, placeholderTeams, type Draft } from "./draft";

export interface QuickFix {
  title: string;
  detail: string;
  recommended?: boolean;
  run: () => void;
}

/** One-click ways out of an invalid group setup. */
export function groupQuickFixes(
  draft: Draft,
  check: GroupCheck,
  patch: (c: Partial<TournamentConfig>) => void,
  setDraft: (d: Draft) => void,
): QuickFix[] {
  if (draft.format !== "groups" || check.ok) return [];
  const { teams, config } = draft;
  const n = teams.length;
  const groups = Math.max(1, Math.min(2, Math.floor(n / 3) || 1));
  const missing = Math.max(2, config.groupCount * 2 - n);
  return [
    {
      title: `Use ${groups} group${groups === 1 ? "" : "s"} of ${Math.ceil(n / groups)}`,
      detail: `Top 2 advance → ${groups * 2}-team knockout`,
      recommended: true,
      run: () => patch({ groupCount: groups, advance: Math.min(2, Math.floor(n / groups) - 1) || 1 }),
    },
    {
      title: `Add ${missing} more teams`,
      detail: `Keep ${config.groupCount} groups of 2`,
      run: () => setDraft({ ...draft, teams: [...teams, ...placeholderTeams(missing, n)] }),
    },
    {
      title: "Switch to round-robin",
      detail: `${n} teams, ${(n * (n - 1)) / 2} matches, no groups`,
      run: () => setDraft(changeFormat(draft, "roundrobin")),
    },
  ];
}
