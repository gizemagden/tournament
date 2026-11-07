import { buildDouble, buildSingle, buildSingleFromSlots, bracketOrder, nextPow2, roundName } from "./elim.ts";
import { buildLeagueMatches, computeStandings } from "./league.ts";
import { pairSwiss } from "./swiss.ts";
import type {
  Match,
  Resolved,
  Result,
  ScheduleConfig,
  Side,
  StandRow,
  Src,
  Team,
  Tournament,
  TournamentConfig,
} from "./types.ts";

export const DEFAULT_CONFIG: TournamentConfig = {
  format: "single",
  seeding: "manual",
  thirdPlace: false,
  bracketReset: true,
  byesTo: "top",
  boEarly: 1,
  boFinal: 1,
  ties: "pens",
  groupCount: 4,
  advance: 2,
  wildcards: 0,
  swissRounds: 3,
  homeAway: false,
  topTwoFinal: false,
  points: { w: 3, d: 1, l: 0 },
  tiebreakers: ["gd", "gf", "h2h"],
};

export const DEFAULT_SCHEDULE: ScheduleConfig = {
  enabled: false,
  pitches: 2,
  start: "10:00",
  slotMin: 45,
};

export const SWISS_TIEBREAKERS: TournamentConfig["tiebreakers"] = ["opp", "h2h", "gd"];

export function isLeagueLike(format: TournamentConfig["format"]): boolean {
  return format === "roundrobin" || format === "swiss" || format === "groups";
}

export function groupIds(count: number): string[] {
  return Array.from({ length: count }, (_, i) => String.fromCharCode(65 + i));
}

export function shuffle<T>(list: T[], rand: () => number = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Distribute seeded teams into groups (snake order, so strong teams are spread). */
export function distributeGroups(names: string[], count: number): Record<string, string[]> {
  const ids = groupIds(count);
  const out: Record<string, string[]> = Object.fromEntries(ids.map((g) => [g, []]));
  names.forEach((name, i) => {
    const pot = Math.floor(i / count);
    const pos = i % count;
    const g = ids[pot % 2 === 0 ? pos : count - 1 - pos]!;
    out[g]!.push(name);
  });
  return out;
}

export function groupSizes(n: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => Math.floor(n / count) + (i < n % count ? 1 : 0));
}

export interface GroupCheck {
  ok: boolean;
  maxGroups: number;
  message?: string;
  detail?: string;
}

export function checkGroups(n: number, groupCount: number, advance: number): GroupCheck {
  const maxGroups = Math.max(1, Math.floor(n / 2));
  if (groupCount > maxGroups) {
    return {
      ok: false,
      maxGroups,
      message: `Not enough teams for ${groupCount} groups`,
      detail: `Each group needs at least 2 teams, so ${groupCount} groups need ${groupCount * 2}. You have ${n}.`,
    };
  }
  const min = Math.min(...groupSizes(n, groupCount));
  if (advance >= min) {
    return {
      ok: false,
      maxGroups,
      message: `Top ${advance} can't advance from groups of ${min}`,
      detail: `The smallest group has ${min} teams, so at most ${min - 1} can advance.`,
    };
  }
  return { ok: true, maxGroups };
}

export function knockoutSize(config: TournamentConfig): number {
  return config.groupCount * config.advance + config.wildcards;
}

export function countMatches(
  n: number,
  config: TournamentConfig,
): { min: number; max: number; rounds: number; byes: number } {
  const f = config.format;
  if (f === "single") {
    const size = nextPow2(Math.max(2, n));
    return {
      min: n - 1 + (config.thirdPlace && size >= 4 ? 1 : 0),
      max: n - 1 + (config.thirdPlace && size >= 4 ? 1 : 0),
      rounds: Math.log2(size),
      byes: size - n,
    };
  }
  if (f === "double") {
    const size = nextPow2(Math.max(4, n));
    return {
      min: 2 * n - 2,
      max: 2 * n - 2 + (config.bracketReset ? 1 : 0),
      rounds: Math.log2(size) * 2 - 1,
      byes: size - n,
    };
  }
  if (f === "roundrobin") {
    const base = ((n * (n - 1)) / 2) * (config.homeAway ? 2 : 1);
    const rounds = (n % 2 === 0 ? n - 1 : n) * (config.homeAway ? 2 : 1);
    const total = base + (config.topTwoFinal ? 1 : 0);
    return { min: total, max: total, rounds: rounds + (config.topTwoFinal ? 1 : 0), byes: 0 };
  }
  if (f === "swiss") {
    const total = config.swissRounds * Math.floor(n / 2) + (config.topTwoFinal ? 1 : 0);
    return { min: total, max: total, rounds: config.swissRounds + (config.topTwoFinal ? 1 : 0), byes: n % 2 };
  }
  const sizes = groupSizes(n, config.groupCount);
  const groupM = sizes.reduce((s, k) => s + ((k * (k - 1)) / 2) * (config.homeAway ? 2 : 1), 0);
  const q = knockoutSize(config);
  const ko = q >= 2 ? q - 1 + (config.thirdPlace && q >= 4 ? 1 : 0) : 0;
  return { min: groupM + ko, max: groupM + ko, rounds: Math.max(...sizes) - 1, byes: q >= 2 ? nextPow2(q) - q : 0 };
}

export interface SetupInput {
  name: string;
  teams: Team[];
  config: TournamentConfig;
  schedule: ScheduleConfig;
}

export function orderTeams(teams: Team[], config: TournamentConfig): Team[] {
  let list = [...teams];
  if (config.seeding === "random") list = shuffle(list);
  else if (config.seeding === "ranking") {
    list = list
      .map((t, i) => ({ t, i }))
      .sort((x, y) => (y.t.rating ?? -Infinity) - (x.t.rating ?? -Infinity) || x.i - y.i)
      .map((x) => x.t);
  }
  if ((config.format === "single" || config.format === "double") && config.byesTo === "random") {
    const byes = nextPow2(Math.max(config.format === "double" ? 4 : 2, list.length)) - list.length;
    if (byes > 0) {
      const chosen = new Set(shuffle(list.map((_, i) => i)).slice(0, byes));
      list = [...list.filter((_, i) => chosen.has(i)), ...list.filter((_, i) => !chosen.has(i))];
    }
  }
  return list;
}

export function createTournament(input: SetupInput): Tournament {
  const config = input.config;
  const teams = orderTeams(input.teams, config);
  const names = teams.map((t) => t.name);
  const base: Tournament = {
    v: 2,
    id: Math.random().toString(36).slice(2, 10),
    name: input.name.trim() || "Untitled tournament",
    created: Date.now(),
    teams,
    config: { ...config, tiebreakers: [...config.tiebreakers] },
    schedule: { ...input.schedule },
    matches: [],
  };
  switch (config.format) {
    case "single":
      base.matches = buildSingle(names, config);
      break;
    case "double":
      base.matches = buildDouble(names, config);
      break;
    case "roundrobin":
      base.matches = buildLeagueMatches(names, {
        homeAway: config.homeAway,
        section: "LEAGUE",
        idPrefix: "lg",
      });
      if (config.topTwoFinal) base.matches.push(finalMatch(config));
      break;
    case "groups": {
      base.groups = distributeGroups(names, config.groupCount);
      base.matches = Object.entries(base.groups).flatMap(([g, members]) =>
        buildLeagueMatches(members, {
          homeAway: config.homeAway,
          section: "GROUP",
          idPrefix: `g${g}`,
          group: g,
        }),
      );
      base.knockoutBuilt = false;
      break;
    }
    case "swiss": {
      base.swissRound = 0;
      base.byes = [];
      const sw = advanceSwiss(base);
      if (config.topTwoFinal) sw.matches.push(finalMatch(config));
      return sw;
    }
  }
  return base;
}

function finalMatch(config: TournamentConfig): Match {
  return {
    id: "final",
    section: "FINAL",
    round: 99,
    label: "Final",
    a: { t: "rank", n: 1 },
    b: { t: "rank", n: 2 },
    bestOf: config.boFinal,
    res: null,
  };
}

export function seedMap(t: Tournament): Record<string, number> {
  return Object.fromEntries(t.teams.map((x, i) => [x.name, i + 1]));
}

export function leagueMatches(t: Tournament): Match[] {
  return t.matches.filter((m) => m.section === "LEAGUE");
}

export function standingsFor(t: Tournament, scope: "league" | "swiss" | { group: string }): StandRow[] {
  const seeds = seedMap(t);
  if (scope === "league") {
    return computeStandings({
      names: t.teams.map((x) => x.name),
      seeds,
      matches: leagueMatches(t),
      points: t.config.points,
      tiebreakers: t.config.tiebreakers,
    });
  }
  if (scope === "swiss") {
    return computeStandings({
      names: t.teams.map((x) => x.name),
      seeds,
      matches: t.matches.filter((m) => m.section === "SWISS"),
      points: t.config.points,
      tiebreakers: t.config.tiebreakers,
      byes: (t.byes ?? []).map((b) => b.name),
    });
  }
  const g = scope.group;
  const members = t.groups?.[g] ?? [];
  const playoff = t.matches.find((m) => m.section === "PLAYOFF" && m.group === g);
  let manual = t.manualOrder?.[g];
  if (playoff?.res && playoff.a.t === "team" && playoff.b.t === "team") {
    const w = playoff.res.w === "a" ? playoff.a.name : playoff.b.name;
    const l = w === playoff.a.name ? playoff.b.name : playoff.a.name;
    manual = [w, l, ...(manual ?? []).filter((n) => n !== w && n !== l)];
  }
  return computeStandings({
    names: members,
    seeds,
    matches: t.matches.filter((m) => m.section === "GROUP" && m.group === g),
    points: t.config.points,
    tiebreakers: t.config.tiebreakers,
    manualOrder: manual,
  });
}

export function leagueComplete(t: Tournament): boolean {
  const ms = leagueMatches(t);
  return ms.length > 0 && ms.every((m) => m.res);
}

/* ------------------------------------------------------------------ */
/* Resolution                                                          */
/* ------------------------------------------------------------------ */

export function resolveAll(t: Tournament): Map<string, Resolved> {
  const byId = new Map(t.matches.map((m) => [m.id, m]));
  const seeds = seedMap(t);
  const cache = new Map<string, Resolved>();
  let league: StandRow[] | null = null;
  const leagueRows = () => (league ??= standingsFor(t, "league"));

  const sideOf = (src: Src): Side => {
    switch (src.t) {
      case "team":
        return { k: "team", name: src.name, seed: seeds[src.name] ?? null };
      case "bye":
        return { k: "bye" };
      case "W": {
        const r = get(src.m);
        return r.winner ?? { k: "tbd", label: `Winner ${byId.get(src.m)?.label ?? ""}`.trim() };
      }
      case "L": {
        const r = get(src.m);
        return r.loser ?? { k: "tbd", label: `Loser ${byId.get(src.m)?.label ?? ""}`.trim() };
      }
      case "P": {
        const r = get(src.m);
        return src.s === "a" ? r.a : r.b;
      }
      case "rank": {
        const ordinal = src.n === 1 ? "1st" : src.n === 2 ? "2nd" : `${src.n}th`;
        const swiss = t.config.format === "swiss";
        if (swiss ? !swissComplete(t) : !leagueComplete(t)) return { k: "tbd", label: `${ordinal} in the table` };
        const row = (swiss ? (league ??= standingsFor(t, "swiss")) : leagueRows())[src.n - 1];
        if (!row || row.unresolved) return { k: "tbd", label: `${ordinal} in the table` };
        return { k: "team", name: row.name, seed: seeds[row.name] ?? null };
      }
    }
  };

  const get = (id: string): Resolved => {
    const hit = cache.get(id);
    if (hit) return hit;
    const m = byId.get(id)!;
    let a = sideOf(m.a);
    let b = sideOf(m.b);
    let needed = true;
    if (m.section === "RS") {
      const gf = byId.get("gf");
      needed = !!gf?.res && gf.res.w === "b";
      if (!needed) {
        a = { k: "tbd", label: "Only if needed" };
        b = { k: "tbd", label: "Only if needed" };
      }
    }
    const aBye = a.k === "bye";
    const bBye = b.k === "bye";
    let r: Resolved;
    if (aBye && bBye) {
      r = { a, b, isBye: false, winner: { k: "bye" }, loser: { k: "bye" }, played: false, ready: false };
    } else if (aBye || bBye) {
      r = { a, b, isBye: true, winner: aBye ? b : a, loser: { k: "bye" }, played: false, ready: false };
    } else {
      const ready = needed && a.k === "team" && b.k === "team";
      const played = !!m.res && ready;
      let winner: Side | null = null;
      let loser: Side | null = null;
      if (played && m.res) {
        if (m.res.w === "a") {
          winner = a;
          loser = b;
        } else if (m.res.w === "b") {
          winner = b;
          loser = a;
        }
      }
      r = { a, b, isBye: false, winner, loser, played, ready };
    }
    cache.set(id, r);
    return r;
  };

  for (const m of t.matches) get(m.id);
  return cache;
}

/* ------------------------------------------------------------------ */
/* Results                                                             */
/* ------------------------------------------------------------------ */

export interface ApplyOutcome {
  tournament: Tournament;
  /** matches whose result was cleared because their participants changed */
  reset: Match[];
}

function participantKey(r: Resolved): string {
  const s = (x: Side) => (x.k === "team" ? x.name : x.k === "bye" ? "<bye>" : "?");
  return `${s(r.a)}|${s(r.b)}`;
}

function clone(t: Tournament): Tournament {
  return structuredClone(t);
}

export function applyResult(t: Tournament, matchId: string, res: Result | null): ApplyOutcome {
  const next = clone(t);
  const target = next.matches.find((m) => m.id === matchId);
  if (!target) return { tournament: t, reset: [] };
  const beforeRes = resolveAll(t);
  const before = new Map([...beforeRes].map(([id, r]) => [id, participantKey(r)]));
  const hadResult = new Set(t.matches.filter((m) => m.res).map((m) => m.id));
  target.res = res;
  target.live = null;
  const cleared = new Set<string>();

  if (next.config.format === "swiss" && target.section === "SWISS") {
    // later rounds depend on this one: drop them and re-pair when complete
    const keep = next.matches.filter((m) => m.round <= target.round || m.section !== "SWISS");
    for (const m of next.matches) {
      if (m.section === "SWISS" && m.round > target.round && m.res) cleared.add(m.id);
    }
    next.matches = keep;
    next.swissRound = target.round + 1;
    next.byes = (next.byes ?? []).filter((b) => b.round <= target.round);
    advanceSwissInPlace(next);
  } else if (next.config.format === "groups" && (target.section === "GROUP" || target.section === "PLAYOFF")) {
    if (next.knockoutBuilt) {
      for (const m of next.matches) {
        if (m.section !== "GROUP" && m.section !== "PLAYOFF" && m.res) cleared.add(m.id);
      }
      next.matches = next.matches.filter((m) => m.section === "GROUP" || m.section === "PLAYOFF");
      next.knockoutBuilt = false;
    }
  }

  for (let guard = 0; guard < 20; guard++) {
    const after = resolveAll(next);
    let changed = false;
    for (const m of next.matches) {
      if (m.id === matchId || !m.res) continue;
      const r = after.get(m.id);
      if (!r || !r.ready || (before.has(m.id) && before.get(m.id) !== participantKey(r))) {
        if (m.section === "SWISS" || m.section === "GROUP") continue;
        m.res = null;
        m.live = null;
        cleared.add(m.id);
        changed = true;
      }
    }
    if (!changed) break;
  }
  const reset = t.matches.filter((m) => cleared.has(m.id) && hadResult.has(m.id) && m.id !== matchId);
  return { tournament: next, reset };
}

export function setLive(
  t: Tournament,
  matchId: string,
  live: { a: number; b: number; games?: Array<[number, number]> } | null,
): Tournament {
  const next = clone(t);
  const m = next.matches.find((x) => x.id === matchId);
  if (m) m.live = live;
  return next;
}

/* ------------------------------------------------------------------ */
/* Swiss                                                               */
/* ------------------------------------------------------------------ */

function advanceSwissInPlace(t: Tournament): void {
  const total = t.config.swissRounds;
  const current = t.swissRound ?? 0;
  const roundMatches = t.matches.filter((m) => m.section === "SWISS" && m.round === current - 1);
  if (current > 0 && (current >= total || !roundMatches.every((m) => m.res))) return;
  const names = t.teams.map((x) => x.name);
  const played = new Set<string>();
  for (const m of t.matches) {
    if (m.section === "SWISS" && m.a.t === "team" && m.b.t === "team") {
      played.add(m.a.name < m.b.name ? `${m.a.name}|${m.b.name}` : `${m.b.name}|${m.a.name}`);
    }
  }
  const order = current === 0 ? names : standingsFor(t, "swiss").map((r) => r.name);
  const hadBye = new Set((t.byes ?? []).map((b) => b.name));
  const { pairs, bye } = pairSwiss(order, played, hadBye, current === 0);
  pairs.forEach(([a, b], i) => {
    t.matches.push({
      id: `sw${current + 1}-${i}`,
      section: "SWISS",
      round: current,
      label: `T${i + 1}`,
      a: { t: "team", name: a },
      b: { t: "team", name: b },
      bestOf: 1,
      res: null,
    });
  });
  if (bye) (t.byes ??= []).push({ name: bye, round: current });
  t.swissRound = current + 1;
}

export function advanceSwiss(t: Tournament): Tournament {
  const next = clone(t);
  advanceSwissInPlace(next);
  return next;
}

/** After saving a Swiss result, generate the next round when the current one is complete. */
export function afterSwissResult(t: Tournament): Tournament {
  if (t.config.format !== "swiss") return t;
  return advanceSwiss(t);
}

export function swissComplete(t: Tournament): boolean {
  const total = t.config.swissRounds;
  if ((t.swissRound ?? 0) < total) return false;
  return t.matches.filter((m) => m.section === "SWISS").every((m) => m.res);
}

/* ------------------------------------------------------------------ */
/* Groups                                                              */
/* ------------------------------------------------------------------ */

export function groupStageComplete(t: Tournament): boolean {
  const ms = t.matches.filter((m) => m.section === "GROUP");
  return ms.length > 0 && ms.every((m) => m.res);
}

export interface GroupTie {
  group: string;
  teams: string[];
  /** ranks (1-based) the tied teams are fighting over */
  ranks: number[];
  blocking: boolean;
}

export function groupTies(t: Tournament): GroupTie[] {
  if (!t.groups) return [];
  const out: GroupTie[] = [];
  const adv = t.config.advance;
  for (const g of Object.keys(t.groups)) {
    const rows = standingsFor(t, { group: g });
    const tied = rows.filter((r) => r.unresolved);
    if (tied.length === 0) continue;
    const touchesCut = tied.some((r) => r.rank <= adv + (t.config.wildcards > 0 ? 1 : 0));
    out.push({
      group: g,
      teams: tied.map((r) => r.name),
      ranks: tied.map((r) => r.rank),
      blocking: touchesCut && groupStageComplete(t),
    });
  }
  return out;
}

export interface KnockoutQualifier {
  name: string;
  group: string;
  pos: number;
  pts: number;
  gd: number;
  gf: number;
  seed: number;
  wildcard: boolean;
}

export function groupQualifiers(t: Tournament): KnockoutQualifier[] {
  if (!t.groups) return [];
  const q: KnockoutQualifier[] = [];
  const extra: KnockoutQualifier[] = [];
  for (const g of Object.keys(t.groups)) {
    const rows = standingsFor(t, { group: g });
    rows.forEach((r, i) => {
      const item = {
        name: r.name,
        group: g,
        pos: i + 1,
        pts: r.pts,
        gd: r.gd,
        gf: r.gf,
        seed: r.seed,
        wildcard: false,
      };
      if (i < t.config.advance) q.push(item);
      else if (i === t.config.advance) extra.push({ ...item, wildcard: true });
    });
  }
  const better = (x: KnockoutQualifier, y: KnockoutQualifier) =>
    y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || x.seed - y.seed;
  extra.sort(better);
  return [...q, ...extra.slice(0, t.config.wildcards)];
}

export interface DrawPair {
  label: string;
  ag: string;
  a: string;
  bg: string;
  b: string;
}

export function knockoutSlots(t: Tournament): Src[] {
  const q = groupQualifiers(t);
  const size = nextPow2(Math.max(2, q.length));
  const ids = Object.keys(t.groups ?? {});
  const adv = t.config.advance;
  const find = (g: string, pos: number) => q.find((x) => x.group === g && x.pos === pos);
  if (adv === 2 && t.config.wildcards === 0 && ids.length % 2 === 0 && q.length === size) {
    const slots: Src[] = [];
    const push = (g1: string, g2: string) => {
      slots.push({ t: "team", name: find(g1, 1)!.name }, { t: "team", name: find(g2, 2)!.name });
    };
    for (let i = 0; i < ids.length; i += 2) push(ids[i]!, ids[i + 1]!);
    for (let i = 0; i < ids.length; i += 2) push(ids[i + 1]!, ids[i]!);
    return slots;
  }
  const ranked = [...q].sort(
    (x, y) =>
      x.pos - y.pos ||
      (x.wildcard ? 1 : 0) - (y.wildcard ? 1 : 0) ||
      y.pts - x.pts ||
      y.gd - x.gd ||
      y.gf - x.gf ||
      x.seed - y.seed,
  );
  return bracketOrder(size).map((s): Src => (ranked[s - 1] ? { t: "team", name: ranked[s - 1]!.name } : { t: "bye" }));
}

export function knockoutDraw(t: Tournament): DrawPair[] {
  if (!t.groups) return [];
  const slots = knockoutSlots(t);
  const q = groupQualifiers(t);
  const info = (s: Src) => {
    if (s.t !== "team") return { g: "", p: "BYE", n: "" };
    const x = q.find((y) => y.name === s.name)!;
    const ord = x.pos === 1 ? "1" : x.pos === 2 ? "2" : String(x.pos);
    return { g: `${ord}${x.group}`, p: s.name, n: ord };
  };
  const pairs: DrawPair[] = [];
  for (let i = 0; i < slots.length; i += 2) {
    const a = info(slots[i]!);
    const b = info(slots[i + 1]!);
    pairs.push({ label: `M${i / 2 + 1}`, ag: a.g, a: a.p, bg: b.g, b: b.p });
  }
  return pairs;
}

export function buildKnockout(t: Tournament): Tournament {
  const next = clone(t);
  next.matches = next.matches.filter((m) => m.section === "GROUP" || m.section === "PLAYOFF");
  next.matches.push(...buildSingleFromSlots(knockoutSlots(t), t.config, "k"));
  next.knockoutBuilt = true;
  return next;
}

export function setGroupOrder(t: Tournament, group: string, order: string[]): Tournament {
  const next = clone(t);
  (next.manualOrder ??= {})[group] = order;
  return next;
}

export function addPlayoff(t: Tournament, group: string, a: string, b: string): Tournament {
  const next = clone(t);
  if (next.matches.some((m) => m.section === "PLAYOFF" && m.group === group)) return next;
  next.matches.push({
    id: `po-${group}`,
    section: "PLAYOFF",
    round: 98,
    label: `Group ${group} play-off`,
    a: { t: "team", name: a },
    b: { t: "team", name: b },
    bestOf: 1,
    group,
    res: null,
  });
  return next;
}

/* ------------------------------------------------------------------ */
/* Outcome                                                             */
/* ------------------------------------------------------------------ */

export interface Podium {
  first: string;
  second: string | null;
  third: string | null;
  finalMatch: Match | null;
}

function nameOf(s: Side | null): string | null {
  return s && s.k === "team" ? s.name : null;
}

export function getPodium(t: Tournament): Podium | null {
  const res = resolveAll(t);
  const f = t.config.format;
  const third = (): string | null => {
    const m = t.matches.find((x) => x.section === "3RD");
    return m ? nameOf(res.get(m.id)?.winner ?? null) : null;
  };
  if (f === "single" || f === "groups") {
    const mains = t.matches.filter((m) => m.section === "main");
    if (mains.length === 0) return null;
    const last = mains.reduce((a, b) => (b.round > a.round ? b : a));
    const r = res.get(last.id)!;
    const w = nameOf(r.winner);
    return w ? { first: w, second: nameOf(r.loser), third: third(), finalMatch: last } : null;
  }
  if (f === "double") {
    const rs = t.matches.find((m) => m.id === "rs");
    const gf = t.matches.find((m) => m.id === "gf")!;
    const useRs = rs && res.get("rs")?.ready;
    const fm = useRs ? rs! : gf;
    const r = res.get(fm.id)!;
    const w = nameOf(r.winner);
    return w ? { first: w, second: nameOf(r.loser), third: null, finalMatch: fm } : null;
  }
  if (f === "roundrobin" || f === "swiss") {
    if (t.config.topTwoFinal) {
      const fm = t.matches.find((m) => m.section === "FINAL")!;
      const r = res.get(fm.id)!;
      const w = nameOf(r.winner);
      return w ? { first: w, second: nameOf(r.loser), third: leagueRowName(t, 3), finalMatch: fm } : null;
    }
    if (f === "roundrobin" ? !leagueComplete(t) : !swissComplete(t)) return null;
    const rows = standingsFor(t, f === "roundrobin" ? "league" : "swiss");
    if (f === "roundrobin" && rows[0]?.unresolved) return null;
    return { first: rows[0]!.name, second: rows[1]?.name ?? null, third: rows[2]?.name ?? null, finalMatch: null };
  }
  return null;
}

function leagueRowName(t: Tournament, n: number): string | null {
  return standingsFor(t, t.config.format === "swiss" ? "swiss" : "league")[n - 1]?.name ?? null;
}

export function getChampion(t: Tournament): string | null {
  return getPodium(t)?.first ?? null;
}

export function stageOf(t: Tournament): "setup" | "play" | "draw" | "done" {
  if (getChampion(t)) return "done";
  if (t.config.format === "groups" && !t.knockoutBuilt) return groupStageComplete(t) ? "draw" : "play";
  return "play";
}

export function realMatches(t: Tournament): Match[] {
  const res = resolveAll(t);
  return t.matches.filter((m) => {
    const r = res.get(m.id);
    if (!r) return false;
    if (r.isBye || r.winner?.k === "bye") return false;
    if (m.section === "RS" && !r.ready) return false;
    return true;
  });
}

export function progress(t: Tournament): { played: number; total: number } {
  const ms = realMatches(t);
  return { played: ms.filter((m) => m.res).length, total: ms.length };
}

/** First match that is ready to be scored and has no result. */
export function nextToScore(t: Tournament): Match | null {
  const res = resolveAll(t);
  const order = scheduleOrder(t);
  return order.find((m) => res.get(m.id)?.ready && !m.res) ?? null;
}

export function matchRoundLabel(t: Tournament, m: Match): string {
  const f = t.config.format;
  if (m.section === "main") {
    const count = t.matches.filter((x) => x.section === "main" && x.round === m.round).length;
    return roundName(count);
  }
  if (m.section === "3RD") return "Third place";
  if (m.section === "W") {
    const count = t.matches.filter((x) => x.section === "W" && x.round === m.round).length;
    return count === 1 ? "Winners final" : `Winners · ${roundName(count)}`;
  }
  if (m.section === "L") return m.label === "L Final" ? "Losers final" : `Losers round ${m.round + 1}`;
  if (m.section === "GF") return "Grand final";
  if (m.section === "RS") return "Reset";
  if (m.section === "FINAL") return "Final";
  if (m.section === "PLAYOFF") return `Group ${m.group} play-off`;
  if (m.section === "GROUP") return `Group ${m.group} · matchday ${m.round + 1}`;
  if (f === "swiss") return `Round ${m.round + 1}`;
  return `Round ${m.round + 1}`;
}

/** Matches in the order they would be played. */
export function scheduleOrder(t: Tournament): Match[] {
  const phase = (m: Match): number => {
    switch (m.section) {
      case "main":
        return m.round * 10;
      case "3RD":
        return m.round * 10 - 1;
      case "W":
        return m.round * 20;
      case "L":
        return (m.round + 1) * 10 + 2;
      case "GF":
        return 900;
      case "RS":
        return 901;
      case "LEAGUE":
      case "GROUP":
      case "SWISS":
        return m.round * 10;
      case "PLAYOFF":
        return 500;
      case "FINAL":
        return 1000;
    }
  };
  const koOffset = (m: Match) => (m.section === "main" && t.config.format === "groups" ? 2000 : 0);
  const idx = new Map(t.matches.map((m, i) => [m.id, i]));
  return [...t.matches].sort(
    (x, y) => phase(x) + koOffset(x) - (phase(y) + koOffset(y)) || idx.get(x.id)! - idx.get(y.id)!,
  );
}

export interface SlotRow {
  time: string;
  round: string;
  cells: Array<string | null>;
}

function addMinutes(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10));
  const total = ((h ?? 0) * 60 + (m ?? 0) + minutes) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function buildSchedule(t: Tournament): SlotRow[] {
  const res = resolveAll(t);
  const real = new Set(realMatches(t).map((m) => m.id));
  const pitches = Math.max(1, t.schedule.pitches);
  const rows: SlotRow[] = [];
  let lastKey = "";
  let slotIdx = -1;
  let cursor = 0;
  for (const m of scheduleOrder(t)) {
    if (!real.has(m.id) && !(m.section === "RS")) continue;
    if (m.section === "RS" && !res.get(m.id)?.ready) continue;
    const key = `${m.section}:${m.round}`;
    if (key !== lastKey || cursor >= pitches) {
      slotIdx++;
      cursor = 0;
      lastKey = key;
      rows.push({
        time: addMinutes(t.schedule.start, slotIdx * t.schedule.slotMin),
        round: matchRoundLabel(t, m),
        cells: Array.from({ length: pitches }, () => null),
      });
    }
    rows[rows.length - 1]!.cells[cursor++] = m.id;
  }
  return rows;
}

export function matchTime(t: Tournament, id: string): { time: string; pitch: number } | null {
  if (!t.schedule.enabled) return null;
  const rows = buildSchedule(t);
  for (const r of rows) {
    const p = r.cells.indexOf(id);
    if (p >= 0) return { time: r.time, pitch: p + 1 };
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Result helpers                                                      */
/* ------------------------------------------------------------------ */

export function resultFromScores(
  a: number,
  b: number,
  tie?: { w: "a" | "b"; how: Result["how"]; pa?: number; pb?: number },
): Result {
  if (a > b) return { a, b, w: "a" };
  if (b > a) return { a, b, w: "b" };
  if (tie) return { a, b, w: tie.w, how: tie.how, pa: tie.pa, pb: tie.pb };
  return { a, b, w: "d" };
}

export function allowsDraw(m: Match): boolean {
  return m.section === "LEAGUE" || m.section === "GROUP" || m.section === "SWISS";
}

export function toJson(t: Tournament): string {
  return JSON.stringify(t);
}
