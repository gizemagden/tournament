import { roundName, shortRoundName } from "../model/elim.ts";
import type { Match, Resolved, Section, Tournament } from "../model/types.ts";
import type { TagTone } from "./kit";

export const CW = 236;
const CH = 72;
const GAP = 48;
const SLOT = 108;
export const HEAD = 52;
const LABEL = 24;
const BAND = 40;

interface Placed {
  m: Match;
  x: number;
  y: number;
}
interface Head {
  key: string;
  x: number;
  y: number;
  name: string;
  sub: string;
}
interface Band {
  y: number;
  label: string;
  tone: TagTone;
  sub: string;
}
interface Link {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  bright: boolean;
}
interface RoundChip {
  key: string;
  label: string;
  x: number;
  sub: string;
  done: boolean;
  current: boolean;
}

export interface Layout {
  cards: Placed[];
  heads: Head[];
  bands: Band[];
  links: Link[];
  chips: RoundChip[];
  w: number;
  h: number;
  sections: Record<string, { y: number; h: number }>;
}

function layoutSection(
  t: Tournament,
  res: Map<string, Resolved>,
  section: Section,
  x0: number,
  y0: number,
  names: (round: number, count: number) => { name: string; sub: string },
  out: Layout,
  keyPrefix: string,
): { right: number; bottom: number; pos: Map<string, Placed> } {
  const ms = t.matches.filter((m) => m.section === section);
  const rounds = Math.max(-1, ...ms.map((m) => m.round)) + 1;
  const pos = new Map<string, Placed>();
  const yStart = y0 + HEAD + LABEL;
  let bottom = yStart;
  for (let r = 0; r < rounds; r++) {
    const inRound = ms.filter((m) => m.round === r);
    const x = x0 + r * (CW + GAP);
    inRound.forEach((m, i) => {
      const feeders = [m.a, m.b]
        .filter((s) => s.t === "W" && ms.some((x2) => x2.id === (s as { m: string }).m))
        .map((s) => pos.get((s as { m: string }).m))
        .filter((p): p is Placed => !!p);
      let y: number;
      if (feeders.length === 2) y = (feeders[0]!.y + feeders[1]!.y) / 2;
      else if (feeders.length === 1) y = feeders[0]!.y;
      else y = yStart + i * SLOT;
      const placed = { m, x, y };
      pos.set(m.id, placed);
      out.cards.push(placed);
      bottom = Math.max(bottom, y + CH + 20);
      for (const f of feeders) {
        out.links.push({ x0: f.x + CW, y0: f.y + CH / 2, x1: x, y1: y + CH / 2, bright: !!f.m.res });
      }
    });
    const done = inRound.filter((m) => m.res || res.get(m.id)?.isBye || res.get(m.id)?.winner?.k === "bye").length;
    const nm = names(r, inRound.length);
    out.heads.push({
      key: `${keyPrefix}${r}`,
      x,
      y: y0,
      name: nm.name,
      sub: nm.sub || `${done} of ${inRound.length} done`,
    });
  }
  return { right: x0 + rounds * (CW + GAP) - GAP, bottom, pos };
}

/** Positions every card, header, band and connector of the bracket canvas. */
export function buildLayout(t: Tournament, res: Map<string, Resolved>): Layout {
  const out: Layout = { cards: [], heads: [], bands: [], links: [], chips: [], w: 0, h: 0, sections: {} };
  const f = t.config.format;
  if (f === "double") {
    const kWB = Math.max(-1, ...t.matches.filter((m) => m.section === "W").map((m) => m.round)) + 1;
    out.bands.push({ y: 0, label: "Winners bracket", tone: "accent", sub: "0 losses" });
    const wb = layoutSection(
      t,
      res,
      "W",
      0,
      BAND,
      (_r, c) => ({
        name: c === 1 ? "W Final" : shortRoundName(c),
        sub: "",
      }),
      out,
      "w",
    );
    out.sections.W = { y: 0, h: wb.bottom };
    const lbY = wb.bottom + 40;
    out.bands.push({ y: lbY, label: "Losers bracket", tone: "warn", sub: "1 loss · next loss is out" });
    const lb = layoutSection(
      t,
      res,
      "L",
      0,
      lbY + BAND,
      (r, c) => {
        const last = c === 1 && r === 2 * (kWB - 1) - 1;
        return { name: last ? "L Final" : `L${r + 1}`, sub: "" };
      },
      out,
      "l",
    );
    out.sections.L = { y: lbY, h: lb.bottom - lbY };
    const gx = Math.max(wb.right, lb.right) + GAP;
    const gfY = (wb.bottom + lb.bottom) / 2 - 140;
    out.bands.push({
      y: Math.max(0, gfY - HEAD - LABEL - BAND + 40),
      label: "Grand final",
      tone: "inverse",
      sub:
        t.matches.find((m) => m.id === "gf")?.bestOf === 1
          ? "One match"
          : `Best of ${t.matches.find((m) => m.id === "gf")?.bestOf}`,
    });
    const gf = t.matches.find((m) => m.id === "gf")!;
    const gfP = { m: gf, x: gx, y: gfY };
    out.cards.push(gfP);
    out.heads.push({ key: "gf", x: gx, y: gfY - HEAD - LABEL, name: "Grand final", sub: "" });
    const wbFinal = wb.pos.get(gf.a.t === "W" ? gf.a.m : "");
    const lbFinal = lb.pos.get(gf.b.t === "W" ? gf.b.m : "");
    for (const p of [wbFinal, lbFinal]) {
      if (p) out.links.push({ x0: p.x + CW, y0: p.y + CH / 2, x1: gx, y1: gfY + CH / 2, bright: !!p.m.res });
    }
    const rs = t.matches.find((m) => m.id === "rs");
    const right = gx + CW;
    let bottom = Math.max(wb.bottom, lb.bottom);
    if (rs) {
      out.cards.push({ m: rs, x: gx, y: gfY + 180 });
      out.heads.push({ key: "rs", x: gx, y: gfY + 180 - 30, name: "Reset", sub: "" });
      bottom = Math.max(bottom, gfY + 180 + CH + 40);
    }
    out.w = right + 8;
    out.h = bottom + 16;
    for (let r = 0; r < kWB; r++) {
      const c = t.matches.filter((m) => m.section === "W" && m.round === r);
      const done = c.every((m) => m.res || res.get(m.id)?.isBye || res.get(m.id)?.winner?.k === "bye");
      out.chips.push({
        key: `w${r}`,
        label: c.length === 1 ? "W Final" : shortRoundName(c.length),
        x: r * (CW + GAP),
        sub: `${c.filter((m) => m.res).length}/${c.length}`,
        done,
        current: false,
      });
    }
    const gDone = !!gf.res;
    out.chips.push({ key: "gf", label: "Grand final", x: gx, sub: "", done: gDone, current: false });
    return finishChips(out);
  }

  // single elimination (also the groups knockout)
  const mains = t.matches.filter((m) => m.section === "main");
  const sec = layoutSection(t, res, "main", 0, 0, (_r, c) => ({ name: roundName(c), sub: "" }), out, "m");
  let bottom = sec.bottom;
  const third = t.matches.find((m) => m.section === "3RD");
  const final = mains.reduce<Match | null>((a, b) => (!a || b.round > a.round ? b : a), null);
  if (third && final) {
    const fp = sec.pos.get(final.id)!;
    out.cards.push({ m: third, x: fp.x, y: fp.y + 190 });
    out.heads.push({ key: "3rd", x: fp.x, y: fp.y + 190 - 34, name: "Third place", sub: "" });
    bottom = Math.max(bottom, fp.y + 190 + CH + 30);
  }
  out.w = sec.right + 8;
  out.h = bottom + 16;
  const rounds = Math.max(-1, ...mains.map((m) => m.round)) + 1;
  for (let r = 0; r < rounds; r++) {
    const c = mains.filter((m) => m.round === r);
    const real = c.filter((m) => !res.get(m.id)?.isBye && res.get(m.id)?.winner?.k !== "bye");
    const done = real.every((m) => m.res);
    out.chips.push({
      key: `m${r}`,
      label: shortRoundName(c.length),
      x: r * (CW + GAP),
      sub: `${real.filter((m) => m.res).length}/${real.length}`,
      done,
      current: false,
    });
  }
  return finishChips(out);
}

function finishChips(out: Layout): Layout {
  const cur = out.chips.findIndex((c) => !c.done);
  out.chips.forEach((c, i) => (c.current = i === (cur === -1 ? out.chips.length - 1 : cur)));
  return out;
}
