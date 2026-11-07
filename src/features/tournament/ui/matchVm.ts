import type { Match, Resolved, Result, Side, Tournament } from "../model/types.ts";
import { cn } from "./cn";
import type { TagTone } from "./kit";
import { cardCls, type RowState } from "./matchStyles";

export interface RowVm {
  seed: string;
  name: string;
  score: string;
  state: RowState;
  tag?: { text: string; tone: TagTone } | null;
  tick: boolean;
  games?: Array<"w" | "l" | "-">;
  mine: boolean;
}

export interface CardVm {
  rows: [RowVm, RowVm];
  note: string | null;
  cls: string;
  isBye: boolean;
  live: boolean;
  played: boolean;
  ready: boolean;
  aria: string;
}

export function sideName(s: Side): string {
  return s.k === "team" ? s.name : s.k === "bye" ? "BYE" : s.label;
}

function pointsNote(t: Tournament, m: Match): string | null {
  if (!m.res || m.res.w !== "d") return null;
  const d = t.config.points.d;
  return `Draw · ${d} pt${d === 1 ? "" : "s"} each`;
}

function resultNote(t: Tournament, m: Match): string | null {
  const r = m.res;
  if (!r) return null;
  if (r.w === "d") return pointsNote(t, m);
  if (r.a !== null && r.a === r.b) {
    if (r.how === "pens") return `Pens ${r.pa ?? 0}–${r.pb ?? 0}`;
    if (r.how === "et") return "After extra time";
    if (r.how === "pick") return "Decided by organizer";
  }
  return null;
}

export function nextLabel(t: Tournament, m: Match): string {
  if (m.section === "main") {
    const count = t.matches.filter((x) => x.section === "main" && x.round === m.round + 1).length;
    if (count === 1) return "→ Final";
    if (count === 2) return "→ SF";
    if (count === 4) return "→ QF";
    return `→ R${count * 2}`;
  }
  if (m.section === "W") return "→ next round";
  return "→ next";
}

export function cardVm(t: Tournament, m: Match, r: Resolved, follow: string | null, nextId: string | null): CardVm {
  const isBye = r.isBye;
  const res = m.res && r.played ? m.res : null;
  const lbOrOut = (side: "a" | "b"): RowVm["tag"] => {
    if (!res || res.w === "d") return null;
    const lost = res.w !== side;
    if (!lost) return null;
    if (t.config.format !== "double") return null;
    if (m.section === "W") return { text: "↓ LB", tone: "warn" };
    if (m.section === "L") return { text: "Out", tone: "neutral" };
    return null;
  };
  const make = (s: Side, side: "a" | "b"): RowVm => {
    const isTeam = s.k === "team";
    const mine = !!follow && s.k === "team" && s.name === follow;
    const base: RowVm = {
      seed: s.k === "team" && s.seed ? String(s.seed) : "",
      name: sideName(s),
      score: "–",
      state: s.k === "tbd" ? "tbd" : "plain",
      tag: null,
      tick: false,
      mine,
    };
    if (m.live && !res && isTeam) {
      base.score = String(side === "a" ? m.live.a : m.live.b);
      return base;
    }
    if (res) {
      const v = side === "a" ? res.a : res.b;
      base.score = v === null ? "" : String(v);
      if (res.w === "d") base.state = "plain";
      else if (res.w === side) {
        base.state = "win";
        base.tick = true;
      } else base.state = t.config.format === "double" && m.section === "L" ? "out" : "lose";
      base.tag = lbOrOut(side);
      if (res.games && m.bestOf > 1) {
        base.games = res.games.map(([ga, gb]) => {
          const mineScore = side === "a" ? ga : gb;
          const other = side === "a" ? gb : ga;
          return mineScore > other ? "w" : "l";
        });
      }
    }
    return base;
  };
  let rows: [RowVm, RowVm];
  if (isBye) {
    const adv = r.a.k === "bye" ? "b" : "a";
    const advSide = adv === "a" ? r.a : r.b;
    const advRow = make(advSide, adv);
    advRow.state = "adv";
    advRow.score = "";
    advRow.tag = { text: nextLabel(t, m), tone: "warn" };
    const byeRow: RowVm = { seed: "", name: "BYE", score: "", state: "bye", tick: false, mine: false };
    rows = adv === "a" ? [advRow, byeRow] : [byeRow, advRow];
  } else {
    rows = [make(r.a, "a"), make(r.b, "b")];
  }
  const live = !!m.live && !res;
  const cls = cn(
    cardCls,
    isBye && "border-dashed bg-transparent",
    live && "border-2 border-info",
    nextId === m.id && "shadow-[0_0_0_3px_var(--color-info-soft)]",
    m.section === "GF" && "border-2 border-accent",
    m.section === "RS" && !r.ready && "border-dashed bg-transparent",
  );
  const note = res ? resultNote(t, m) : null;
  const names = `${sideName(r.a)} against ${sideName(r.b)}`;
  const aria = res
    ? `${m.label}, ${names}, ${res.a ?? ""}–${res.b ?? ""}`
    : live
      ? `${m.label} live, ${names}`
      : `${m.label}, ${names}`;
  return { rows, note, cls, isBye, live, played: !!res, ready: r.ready, aria };
}

export function describeResult(r: Resolved, res: Result): string {
  const a = sideName(r.a);
  const b = sideName(r.b);
  const win = res.w === "a" ? a : res.w === "b" ? b : null;
  const score = `${res.a ?? "–"}–${res.b ?? "–"}`;
  const pens =
    res.how === "pens" ? ` (pens ${res.pa ?? 0}–${res.pb ?? 0})` : res.how === "et" ? " (after extra time)" : "";
  return win ? `${win} ${score}${pens}` : `${a} ${score} ${b}`;
}
