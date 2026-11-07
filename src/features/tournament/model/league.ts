import type { Match, StandRow, TieRule } from "./types.ts";

type Pair = [string, string];

/** Circle method. Odd team counts get a rest slot (null) that is dropped. */
export function circleRounds(names: string[]): Pair[][] {
  const list: Array<string | null> = [...names];
  if (list.length % 2 === 1) list.push(null);
  const n = list.length;
  const rounds: Pair[][] = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs: Pair[] = [];
    for (let i = 0; i < n / 2; i++) {
      const x = list[i]!;
      const y = list[n - 1 - i]!;
      if (x === null || y === null) continue;
      pairs.push(r % 2 === 0 ? [x, y] : [y, x]);
    }
    rounds.push(pairs);
    // rotate everything except the first element
    list.splice(1, 0, list.pop()!);
  }
  return rounds;
}

export function buildLeagueMatches(
  names: string[],
  opts: {
    homeAway: boolean;
    section: "LEAGUE" | "GROUP";
    idPrefix: string;
    group?: string;
    roundOffset?: number;
    bestOf?: number;
  },
): Match[] {
  const rounds = circleRounds(names);
  const all = opts.homeAway ? [...rounds, ...rounds.map((r) => r.map(([a, b]): Pair => [b, a]))] : rounds;
  const out: Match[] = [];
  all.forEach((pairs, r) => {
    pairs.forEach(([a, b], i) => {
      out.push({
        id: `${opts.idPrefix}${r + 1}-${i}`,
        section: opts.section,
        round: r + (opts.roundOffset ?? 0),
        label: opts.group ? `${opts.group}${r + 1}.${i + 1}` : `R${r + 1}.${i + 1}`,
        a: { t: "team", name: a },
        b: { t: "team", name: b },
        bestOf: opts.bestOf ?? 1,
        group: opts.group,
        res: null,
      });
    });
  });
  return out;
}

export interface StandOptions {
  names: string[];
  seeds: Record<string, number>;
  matches: Match[];
  points: { w: number; d: number; l: number };
  tiebreakers: TieRule[];
  manualOrder?: string[];
  /** teams that received a bye (counts as a win without goals) */
  byes?: string[];
}

interface Raw {
  name: string;
  seed: number;
  p: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  pts: number;
  opponents: string[];
  results: Array<"W" | "D" | "L">;
}

function teamName(s: Match["a"]): string | null {
  return s.t === "team" ? s.name : null;
}

function miniPoints(
  subset: string[],
  matches: Match[],
  points: StandOptions["points"],
): Record<string, { pts: number; gd: number }> {
  const out: Record<string, { pts: number; gd: number }> = {};
  for (const n of subset) out[n] = { pts: 0, gd: 0 };
  for (const m of matches) {
    const a = teamName(m.a);
    const b = teamName(m.b);
    if (!m.res || !a || !b || !(a in out) || !(b in out)) continue;
    const ra = m.res.a ?? 0;
    const rb = m.res.b ?? 0;
    out[a]!.gd += ra - rb;
    out[b]!.gd += rb - ra;
    if (m.res.w === "a") out[a]!.pts += points.w;
    else if (m.res.w === "b") out[b]!.pts += points.w;
    else {
      out[a]!.pts += points.d;
      out[b]!.pts += points.d;
    }
  }
  return out;
}

export function computeStandings(opts: StandOptions): StandRow[] {
  const raw: Record<string, Raw> = {};
  opts.names.forEach((name, i) => {
    raw[name] = {
      name,
      seed: opts.seeds[name] ?? i + 1,
      p: 0,
      w: 0,
      d: 0,
      l: 0,
      gf: 0,
      ga: 0,
      pts: 0,
      opponents: [],
      results: [],
    };
  });
  const { w: pw, d: pd, l: pl } = opts.points;
  for (const m of opts.matches) {
    const an = teamName(m.a);
    const bn = teamName(m.b);
    if (!m.res || !an || !bn) continue;
    const a = raw[an];
    const b = raw[bn];
    if (!a || !b) continue;
    const ra = m.res.a ?? 0;
    const rb = m.res.b ?? 0;
    a.p++;
    b.p++;
    a.gf += ra;
    a.ga += rb;
    b.gf += rb;
    b.ga += ra;
    a.opponents.push(bn);
    b.opponents.push(an);
    if (m.res.w === "a") {
      a.w++;
      b.l++;
      a.pts += pw;
      b.pts += pl;
      a.results.push("W");
      b.results.push("L");
    } else if (m.res.w === "b") {
      b.w++;
      a.l++;
      b.pts += pw;
      a.pts += pl;
      b.results.push("W");
      a.results.push("L");
    } else {
      a.d++;
      b.d++;
      a.pts += pd;
      b.pts += pd;
      a.results.push("D");
      b.results.push("D");
    }
  }
  for (const name of opts.byes ?? []) {
    const r = raw[name];
    if (!r) continue;
    r.p++;
    r.w++;
    r.pts += pw;
    r.results.push("W");
  }

  const rawList = Object.values(raw);
  const oppPts = (name: string) => raw[name]!.opponents.reduce((s, o) => s + (raw[o]?.pts ?? 0), 0);

  const value = (rule: TieRule, group: Raw[]): Record<string, number> => {
    const out: Record<string, number> = {};
    if (rule === "gd") for (const r of group) out[r.name] = r.gf - r.ga;
    else if (rule === "gf") for (const r of group) out[r.name] = r.gf;
    else if (rule === "opp") for (const r of group) out[r.name] = oppPts(r.name);
    else {
      const mini = miniPoints(
        group.map((g) => g.name),
        opts.matches,
        opts.points,
      );
      for (const r of group) out[r.name] = mini[r.name]!.pts * 10000 + mini[r.name]!.gd;
    }
    return out;
  };

  const unresolved = new Set<string>();
  const manualIdx = (n: string) => opts.manualOrder?.indexOf(n) ?? -1;

  const split = (group: Raw[]): Raw[] => {
    if (group.length <= 1) return group;
    for (const rule of opts.tiebreakers) {
      const vals = value(rule, group);
      const distinct = new Set(Object.values(vals));
      if (distinct.size === 1) continue;
      const buckets = [...distinct].sort((x, y) => y - x);
      return buckets.flatMap((v) => split(group.filter((g) => vals[g.name] === v)));
    }
    // organizer decision
    if (opts.manualOrder && group.every((g) => manualIdx(g.name) >= 0)) {
      return [...group].sort((x, y) => manualIdx(x.name) - manualIdx(y.name));
    }
    for (const g of group) unresolved.add(g.name);
    return [...group].sort((x, y) => x.seed - y.seed);
  };

  const byPts = [...new Set(rawList.map((r) => r.pts))].sort((x, y) => y - x);
  const ordered = byPts.flatMap((pts) => split(rawList.filter((r) => r.pts === pts)));

  return ordered.map((r, i) => {
    const prev = ordered[i - 1];
    const next = ordered[i + 1];
    return {
      name: r.name,
      seed: r.seed,
      p: r.p,
      w: r.w,
      d: r.d,
      l: r.l,
      gf: r.gf,
      ga: r.ga,
      gd: r.gf - r.ga,
      pts: r.pts,
      opp: oppPts(r.name),
      form: r.results.slice(-5),
      rank: i + 1,
      tiedPts: prev?.pts === r.pts || next?.pts === r.pts,
      unresolved: unresolved.has(r.name),
    };
  });
}
