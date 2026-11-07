import type { Match, Src, TournamentConfig } from "./types.ts";

export function nextPow2(n: number): number {
  let s = 2;
  while (s < n) s *= 2;
  return s;
}

/** Seed placement for a bracket of `size` slots, e.g. 8 -> 1,8,4,5,2,7,3,6 */
export function bracketOrder(size: number): number[] {
  let order = [1, 2];
  while (order.length < size) {
    const len = order.length * 2;
    order = order.flatMap((x) => [x, len + 1 - x]);
  }
  return order;
}

export function roundName(matchesInRound: number): string {
  if (matchesInRound === 1) return "Final";
  if (matchesInRound === 2) return "Semi-finals";
  if (matchesInRound === 4) return "Quarter-finals";
  return `Round of ${matchesInRound * 2}`;
}

export function shortRoundName(matchesInRound: number): string {
  if (matchesInRound === 1) return "Final";
  if (matchesInRound === 2) return "Semis";
  if (matchesInRound === 4) return "Quarters";
  return `R${matchesInRound * 2}`;
}

function mk(
  id: string,
  section: Match["section"],
  round: number,
  label: string,
  a: Src,
  b: Src,
  bestOf: number,
  group?: string,
): Match {
  return { id, section, round, label, a, b, bestOf, res: null, group };
}

const bye: Src = { t: "bye" };

/**
 * Single elimination from an ordered list of slots (bracket order, length is a
 * power of two). `idPrefix` lets the groups format reuse this for its knockout.
 */
export function buildSingleFromSlots(
  slots: Src[],
  config: Pick<TournamentConfig, "thirdPlace" | "boEarly" | "boFinal">,
  idPrefix = "k",
): Match[] {
  const size = slots.length;
  const rounds = Math.log2(size);
  const out: Match[] = [];
  let counter = 0;
  for (let r = 0; r < rounds; r++) {
    const count = size / 2 ** (r + 1);
    for (let i = 0; i < count; i++) {
      const id = `${idPrefix}${r + 1}-${i}`;
      const a: Src = r === 0 ? slots[i * 2]! : { t: "W", m: `${idPrefix}${r}-${i * 2}` };
      const b: Src = r === 0 ? slots[i * 2 + 1]! : { t: "W", m: `${idPrefix}${r}-${i * 2 + 1}` };
      let label: string;
      if (count === 1) label = "Final";
      else if (count === 2) label = `SF${i + 1}`;
      else if (count === 4) label = `QF${i + 1}`;
      else label = `M${++counter}`;
      const bestOf = count === 1 ? config.boFinal : config.boEarly;
      out.push(mk(id, "main", r, label, a, b, bestOf));
    }
  }
  if (config.thirdPlace && size >= 4) {
    out.push(
      mk(
        `${idPrefix}-3rd`,
        "3RD",
        rounds - 1,
        "3rd place",
        { t: "L", m: `${idPrefix}${rounds - 1}-0` },
        { t: "L", m: `${idPrefix}${rounds - 1}-1` },
        config.boEarly,
      ),
    );
  }
  return out;
}

export function buildSingle(
  names: string[],
  config: Pick<TournamentConfig, "thirdPlace" | "boEarly" | "boFinal">,
): Match[] {
  const size = nextPow2(names.length);
  const slots: Src[] = bracketOrder(size).map((seed) =>
    seed <= names.length ? { t: "team", name: names[seed - 1]! } : bye,
  );
  return buildSingleFromSlots(slots, config, "m");
}

export function buildDouble(
  names: string[],
  config: Pick<TournamentConfig, "bracketReset" | "boEarly" | "boFinal">,
): Match[] {
  const size = nextPow2(Math.max(4, names.length));
  const k = Math.log2(size);
  const out: Match[] = [];
  const order = bracketOrder(size);
  const slots: Src[] = order.map((seed) => (seed <= names.length ? { t: "team", name: names[seed - 1]! } : bye));

  // winners bracket
  let counter = 0;
  for (let r = 0; r < k; r++) {
    const count = size / 2 ** (r + 1);
    for (let i = 0; i < count; i++) {
      const a: Src = r === 0 ? slots[i * 2]! : { t: "W", m: `w${r}-${i * 2}` };
      const b: Src = r === 0 ? slots[i * 2 + 1]! : { t: "W", m: `w${r}-${i * 2 + 1}` };
      let label: string;
      if (count === 1) label = "W Final";
      else if (count === 2) label = `W-SF${i + 1}`;
      else if (count === 4) label = `W-QF${i + 1}`;
      else label = `W-M${++counter}`;
      out.push(mk(`w${r + 1}-${i}`, "W", r, label, a, b, count === 1 ? config.boFinal : config.boEarly));
    }
  }

  // losers bracket: 2(k-1) rounds
  const lbRounds = 2 * (k - 1);
  for (let lr = 1; lr <= lbRounds; lr++) {
    const j = Math.ceil(lr / 2); // which winners round feeds this pair
    const count = size / 2 ** (j + 1);
    const major = lr % 2 === 1; // odd rounds: LB winners play each other (or WB1 losers)
    for (let i = 0; i < count; i++) {
      let a: Src;
      let b: Src;
      if (major) {
        if (lr === 1) {
          a = { t: "L", m: `w1-${i * 2}` };
          b = { t: "L", m: `w1-${i * 2 + 1}` };
        } else {
          a = { t: "W", m: `l${lr - 1}-${i * 2}` };
          b = { t: "W", m: `l${lr - 1}-${i * 2 + 1}` };
        }
      } else {
        // drop-in round: LB winner v loser of winners round j+1, crossed
        const dropRound = j + 1;
        const dropCount = size / 2 ** dropRound;
        const idx = j % 2 === 1 ? dropCount - 1 - i : i;
        a = { t: "W", m: `l${lr - 1}-${i}` };
        b = { t: "L", m: `w${dropRound}-${idx}` };
      }
      const isFinal = lr === lbRounds;
      const label = isFinal ? "L Final" : `L${lr}-${i + 1}`;
      out.push(mk(`l${lr}-${i}`, "L", lr - 1, label, a, b, isFinal ? config.boFinal : config.boEarly));
    }
  }

  const wbFinal = `w${k}-0`;
  const lbFinal = `l${lbRounds}-0`;
  out.push(mk("gf", "GF", 0, "Grand final", { t: "W", m: wbFinal }, { t: "W", m: lbFinal }, config.boFinal));
  if (config.bracketReset) {
    out.push(mk("rs", "RS", 0, "Reset", { t: "P", m: "gf", s: "a" }, { t: "P", m: "gf", s: "b" }, config.boFinal));
  }
  return out;
}

export function winsNeeded(bestOf: number): number {
  return Math.floor(bestOf / 2) + 1;
}
