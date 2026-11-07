export interface SwissPairing {
  pairs: Array<[string, string]>;
  bye: string | null;
}

const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/**
 * Pair a Swiss round. `order` is the current table order (best first); for the
 * first round it is the seed order and the top half meets the bottom half.
 */
export function pairSwiss(order: string[], played: Set<string>, hadBye: Set<string>, first: boolean): SwissPairing {
  let pool = [...order];
  let bye: string | null = null;
  if (pool.length % 2 === 1) {
    const candidates = [...pool].reverse();
    bye = candidates.find((n) => !hadBye.has(n)) ?? candidates[0]!;
    pool = pool.filter((n) => n !== bye);
  }
  if (first) {
    const half = pool.length / 2;
    return {
      pairs: Array.from({ length: half }, (_, i): [string, string] => [pool[i]!, pool[i + half]!]),
      bye,
    };
  }
  const solve = (rest: string[], allowRematch: boolean): Array<[string, string]> | null => {
    if (rest.length === 0) return [];
    const [head, ...others] = rest as [string, ...string[]];
    for (let i = 0; i < others.length; i++) {
      const other = others[i]!;
      if (!allowRematch && played.has(key(head, other))) continue;
      const tail = solve([...others.slice(0, i), ...others.slice(i + 1)], allowRematch);
      if (tail) return [[head, other], ...tail];
    }
    return null;
  };
  const pairs = solve(pool, false) ?? solve(pool, true) ?? [];
  return { pairs, bye };
}

export function recommendedSwissRounds(teams: number): number {
  return Math.max(1, Math.min(teams - 1, Math.ceil(Math.log2(Math.max(2, teams)))));
}
