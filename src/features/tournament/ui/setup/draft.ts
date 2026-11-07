import { DEFAULT_CONFIG, DEFAULT_SCHEDULE, SWISS_TIEBREAKERS, checkGroups, countMatches } from "../../model/core.ts";
import { recommendedSwissRounds } from "../../model/swiss.ts";
import type { Format, ScheduleConfig, TournamentConfig } from "../../model/types.ts";

export interface DraftTeam {
  id: string;
  name: string;
  rating?: number;
  placeholder?: boolean;
}

export interface Draft {
  format: Format;
  name: string;
  teams: DraftTeam[];
  config: TournamentConfig;
  schedule: ScheduleConfig;
}

export const SAMPLE_TEAMS = [
  "Harbor City",
  "Red Valley",
  "Granite FC",
  "Riverside",
  "Northside United",
  "Eastport Rovers",
  "Summit Athletic",
  "Lakeshore",
  "Ironworks",
  "Westfield",
  "Coastal Stars",
  "Pine Hill",
  "Bay Rangers",
  "Union Park",
  "Old Town",
  "Cedar Falls",
];

let counter = 0;
export const newId = () => `t${Date.now().toString(36)}${(counter++).toString(36)}`;

export function sampleTeams(n: number): DraftTeam[] {
  return SAMPLE_TEAMS.slice(0, n).map((name) => ({ id: newId(), name }));
}

export function placeholderTeams(n: number, from = 0): DraftTeam[] {
  return Array.from({ length: n }, (_, i) => ({ id: newId(), name: `Team ${from + i + 1}`, placeholder: true }));
}

export function configFor(format: Format, teamCount: number): TournamentConfig {
  const base: TournamentConfig = { ...DEFAULT_CONFIG, format, tiebreakers: [...DEFAULT_CONFIG.tiebreakers] };
  if (format === "double") base.boFinal = 3;
  if (format === "swiss") {
    base.tiebreakers = [...SWISS_TIEBREAKERS];
    base.swissRounds = Math.min(Math.max(1, teamCount - 1), recommendedSwissRounds(teamCount));
  }
  if (format === "groups") {
    base.thirdPlace = true;
    base.groupCount = teamCount >= 16 ? 4 : teamCount >= 8 ? 2 : Math.max(1, Math.floor(teamCount / 3));
  }
  return base;
}

export function newDraft(format: Format = "single"): Draft {
  const n = format === "roundrobin" ? 6 : format === "groups" ? 16 : 8;
  return { format, name: "", teams: sampleTeams(n), config: configFor(format, n), schedule: { ...DEFAULT_SCHEDULE } };
}

export function changeFormat(d: Draft, format: Format): Draft {
  const n = d.teams.length;
  return { ...d, format, config: { ...configFor(format, n), seeding: d.config.seeding } };
}

/** Parse "Name, 1450" lines. Returns kept teams and a note about what was dropped. */
export function parseTeamLines(
  text: string,
  existing: string[] = [],
): { teams: Array<{ name: string; rating?: number }>; dupes: Array<{ name: string; line: number }> } {
  const teams: Array<{ name: string; rating?: number }> = [];
  const dupes: Array<{ name: string; line: number }> = [];
  const seen = new Set(existing.map((n) => n.toLowerCase()));
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const idx = line.lastIndexOf(",");
    let name = line;
    let rating: number | undefined;
    if (idx > 0) {
      const maybe = Number(line.slice(idx + 1).trim());
      if (Number.isFinite(maybe) && line.slice(idx + 1).trim() !== "") {
        rating = maybe;
        name = line.slice(0, idx).trim();
      }
    }
    if (!name) return;
    if (seen.has(name.toLowerCase())) {
      dupes.push({ name, line: i + 1 });
      return;
    }
    seen.add(name.toLowerCase());
    teams.push({ name, rating });
  });
  return { teams, dupes };
}

export function parseCsv(text: string): {
  teams: Array<{ name: string; rating?: number }>;
  dupes: Array<{ name: string; line: number }>;
} {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const rows = lines.map((l) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, "")));
  const first = rows[0]?.[0]?.toLowerCase();
  const body = first === "name" || first === "team" ? rows.slice(1) : rows;
  return parseTeamLines(body.map((r) => (r[1] ? `${r[0]}, ${r[1]}` : (r[0] ?? ""))).join("\n"));
}

export interface Problem {
  title: string;
  detail: string;
  blocking: boolean;
}

export function minTeams(format: Format): number {
  return format === "double" ? 3 : format === "groups" ? 4 : format === "swiss" ? 3 : format === "roundrobin" ? 3 : 2;
}

export function duplicateNames(teams: DraftTeam[]): Set<string> {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const t of teams) {
    const k = t.name.trim().toLowerCase();
    if (seen.has(k)) dup.add(k);
    seen.add(k);
  }
  return dup;
}

export function problemsOf(d: Draft): Problem[] {
  const out: Problem[] = [];
  const n = d.teams.length;
  if (n < minTeams(d.format)) {
    out.push({
      title: n === 0 ? "No teams yet" : `Need at least ${minTeams(d.format)} teams`,
      detail: `${n} added.`,
      blocking: true,
    });
  }
  if (d.teams.some((t) => !t.name.trim()))
    out.push({ title: "A team has no name", detail: "Give every team a name.", blocking: true });
  const dup = duplicateNames(d.teams);
  if (dup.size)
    out.push({ title: "Duplicate team names", detail: "Every team needs a different name.", blocking: true });
  if (d.format === "groups") {
    const c = checkGroups(n, d.config.groupCount, d.config.advance);
    if (!c.ok) out.push({ title: c.message!, detail: c.detail!, blocking: true });
  }
  return out;
}

export function matchSummary(d: Draft): string {
  const c = countMatches(d.teams.length, d.config);
  return `${d.teams.length} teams · ${c.min === c.max ? c.min : `${c.min}–${c.max}`} matches`;
}
