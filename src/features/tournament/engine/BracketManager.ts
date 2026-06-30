import { Container, Graphics } from "pixi.js";
import { DEFAULT_PIXI_THEME } from "@/lib/theme";
import type { BracketDefinition, TeamSide } from "../types/bracket";
import type { PixiTheme } from "../types/theme";
import type { ChampionPayload, ScoreRequest } from "../types/engine";
import { AnimationEngine } from "./AnimationEngine";
import { MatchCard } from "./MatchCard";

interface Point {
  x: number;
  y: number;
}

function polylineLength(points: Point[]): number {
  let t = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1]!.x - points[i]!.x;
    const dy = points[i + 1]!.y - points[i]!.y;
    t += Math.hypot(dx, dy);
  }
  return t;
}

function buildOrthogonalPath(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): Point[] {
  const midX = x0 + (x1 - x0) * 0.52;
  return [
    { x: x0, y: y0 },
    { x: midX, y: y0 },
    { x: midX, y: y1 },
    { x: x1, y: y1 },
  ];
}

class Connector {
  private readonly dim: Graphics;
  private readonly bright: Graphics;
  private points: Point[] = [];
  private progress = 0;

  private theme: PixiTheme;

  constructor(lineLayer: Container, theme: PixiTheme) {
    this.theme = theme;
    this.dim = new Graphics();
    this.bright = new Graphics();
    lineLayer.addChild(this.dim);
    lineLayer.addChild(this.bright);
  }

  setPoints(points: Point[]): void {
    this.points = points;
    this.progress = 0;
    this.redrawDim();
    this.redrawBright();
  }

  private redrawDim(): void {
    const { points } = this;
    if (points.length < 2) return;
    const g = this.dim;
    g.clear();
    g.moveTo(points[0]!.x, points[0]!.y);
    for (let i = 1; i < points.length; i++) {
      g.lineTo(points[i]!.x, points[i]!.y);
    }
    g.stroke({ width: 2, color: this.theme.connectorDim, alpha: 0.85 });
  }

  private redrawBright(): void {
    const g = this.bright;
    g.clear();
    const { points } = this;
    if (points.length < 2) return;
    const total = polylineLength(points);
    const len = Math.max(0, this.progress * total);
    if (len < 0.5) return;

    let acc = 0;
    g.moveTo(points[0]!.x, points[0]!.y);
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i]!;
      const b = points[i + 1]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const seg = Math.hypot(dx, dy);
      if (acc + seg < len) {
        g.lineTo(b.x, b.y);
        acc += seg;
        continue;
      }
      const need = len - acc;
      const u = seg < 1e-9 ? 1 : need / seg;
      g.lineTo(a.x + dx * u, a.y + dy * u);
      break;
    }
    g.stroke({ width: 3, color: this.theme.connectorBright, alpha: 0.95 });
  }

  setTheme(theme: PixiTheme): void {
    this.theme = theme;
    this.redrawDim();
    this.redrawBright();
  }

  setProgress(p: number): void {
    this.progress = Math.min(1, Math.max(0, p));
    this.redrawBright();
  }

  destroy(): void {
    this.dim.destroy();
    this.bright.destroy();
  }
}

export interface BracketLayoutBounds {
  cx: number;
  cy: number;
  width: number;
  height: number;
}

export interface BracketManagerOptions {
  cardLayer: Container;
  lineLayer: Container;
  data: BracketDefinition;
  screenWidth: number;
  screenHeight: number;
  animEngine: AnimationEngine;
  readOnly?: boolean;
  onBracketChange?: (bracket: BracketDefinition) => void;
  onChampion?: (payload: ChampionPayload) => void;
  onRequestScore?: (req: ScoreRequest) => void;
}

export class BracketManager {
  private readonly cardLayer: Container;
  private readonly lineLayer: Container;
  readonly data: BracketDefinition;
  private theme: PixiTheme;
  private readonly animEngine: AnimationEngine;
  private readonly readOnly: boolean;
  private readonly onBracketChange?: (bracket: BracketDefinition) => void;
  private readonly onChampion?: (payload: ChampionPayload) => void;
  private readonly onRequestScore?: (req: ScoreRequest) => void;

  private roundCards: MatchCard[][] = [];
  private connectors: Connector[] = [];
  private readonly connectorMap = new Map<string, Connector>();
  private didAnimateRestoredConnectors = false;

  private cardW = 160;
  private cardH = 96;
  private readonly leafGap = 14;

  constructor(opts: BracketManagerOptions) {
    this.cardLayer = opts.cardLayer;
    this.lineLayer = opts.lineLayer;
    this.data = opts.data;
    this.theme = opts.data.theme ?? DEFAULT_PIXI_THEME;
    this.animEngine = opts.animEngine;
    this.readOnly = opts.readOnly ?? false;
    this.onBracketChange = opts.onBracketChange;
    this.onChampion = opts.onChampion;
    this.onRequestScore = opts.onRequestScore;
    this.buildCards();
  }

  private buildCards(): void {
    const { rounds } = this.data;
    this.roundCards = rounds.map((round, roundIdx) =>
      round.matches.map((match, matchIdx) => {
        const card = new MatchCard({
          w: this.cardW,
          h: this.cardH,
          match,
          theme: this.theme,
          readOnly: this.readOnly,
          roundLabel: round.label,
          onPickTeam: (side) => this.handlePick(roundIdx, matchIdx, side),
        });
        card.on("hover", (ev: { active: boolean }) => {
          this.animEngine.playCardHover(card, ev.active);
        });
        this.cardLayer.addChild(card);
        return card;
      }),
    );
  }

  private yCenter(roundIdx: number, matchIdx: number): number {
    const { cardH, leafGap } = this;
    if (roundIdx === 0) {
      return matchIdx * (cardH + leafGap) + cardH / 2;
    }
    return (
      (this.yCenter(roundIdx - 1, matchIdx * 2) +
        this.yCenter(roundIdx - 1, matchIdx * 2 + 1)) /
      2
    );
  }

  layout(screenWidth: number, _screenHeight: number): BracketLayoutBounds {
    const { rounds } = this.data;
    const numRounds = rounds.length;
    const margin = 40;
    const usableW = screenWidth - margin * 2;
    const gapX = 28;
    let cardW = (usableW - gapX * (numRounds - 1)) / numRounds;
    cardW = Math.max(118, Math.min(204, cardW));
    this.cardW = cardW;
    this.cardH = Math.round(cardW * 0.52);

    for (const cards of this.roundCards) {
      for (const card of cards) {
        card.setDimensions(this.cardW, this.cardH);
        card.scale.set(1);
      }
    }

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    this.roundCards.forEach((cards, roundIdx) => {
      const x = margin + roundIdx * (cardW + gapX);
      cards.forEach((card, matchIdx) => {
        const cy = this.yCenter(roundIdx, matchIdx);
        const y = cy - this.cardH / 2;
        card.setLayout(x, y);
        card.syncFromData();
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x + this.cardW);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y + this.cardH);
      });
    });

    this.rebuildConnectors();

    return {
      cx: (minX + maxX) / 2,
      cy: (minY + maxY) / 2,
      width: maxX + margin,
      height: maxY + margin,
    };
  }

  private rebuildConnectors(): void {
    for (const c of this.connectors) c.destroy();
    this.connectors = [];
    this.connectorMap.clear();

    const { rounds } = this.data;
    for (let r = 0; r < rounds.length - 1; r++) {
      const count = rounds[r]!.matches.length;
      for (let i = 0; i < count; i++) {
        const from = this.roundCards[r]![i]!;
        const match = rounds[r]!.matches[i]!;
        const to = this.roundCards[r + 1]![Math.floor(i / 2)]!;
        const x0 = from.layoutX + from.cardW;
        const y0 = from.layoutY + from.cardH / 2;
        const x1 = to.layoutX;
        const y1 = to.layoutY + to.cardH / 2;
        const pts = buildOrthogonalPath(x0, y0, x1, y1);
        const conn = new Connector(this.lineLayer, this.theme);
        conn.setPoints(pts);
        if (match.winner) {
          if (!this.didAnimateRestoredConnectors) {
            conn.setProgress(0);
            this.animEngine.animateProgress((p) => conn.setProgress(p), 0, 1, {
              duration: 420,
              ease: "out(3)",
              onComplete: () => conn.setProgress(1),
            });
          } else {
            conn.setProgress(1);
          }
        } else {
          conn.setProgress(0);
        }
        const key = `${r}-${i}`;
        this.connectorMap.set(key, conn);
        this.connectors.push(conn);
      }
    }

    this.didAnimateRestoredConnectors = true;
  }

  applyTheme(theme: PixiTheme): void {
    this.theme = theme;
    this.data.theme = theme;
    for (const c of this.connectors) c.setTheme(theme);
    for (const card of this.roundCards.flat()) card.applyTheme(theme);
  }

  getFlatCardsLeftToRight(): MatchCard[] {
    const list: MatchCard[] = [];
    for (const cards of this.roundCards) {
      list.push(...cards);
    }
    return list;
  }

  private handlePick(roundIdx: number, matchIdx: number, side: TeamSide): void {
    if (this.readOnly) return;

    const rounds = this.data.rounds;
    const match = rounds[roundIdx]!.matches[matchIdx]!;
    if (!match.teamA || !match.teamB) return;

    this.onRequestScore?.({
      roundIdx,
      matchIdx,
      side,
      teamA: match.teamA,
      teamB: match.teamB,
    });
  }

  submitScore(
    roundIdx: number,
    matchIdx: number,
    scoreA: number,
    scoreB: number,
  ): void {
    const rounds = this.data.rounds;
    const match = rounds[roundIdx]!.matches[matchIdx]!;
    if (!match.teamA || !match.teamB) return;

    match.score = { a: scoreA, b: scoreB };
    match.winner = scoreA >= scoreB ? match.teamA : match.teamB;
    const side: TeamSide = match.winner === match.teamA ? "A" : "B";
    const team = match.winner;

    if (roundIdx < rounds.length - 1) {
      const next = rounds[roundIdx + 1]!.matches[Math.floor(matchIdx / 2)]!;
      if (matchIdx % 2 === 0) next.teamA = team;
      else next.teamB = team;
    }

    this.roundCards[roundIdx]![matchIdx]!.syncFromData();
    if (roundIdx < rounds.length - 1) {
      this.roundCards[roundIdx + 1]![Math.floor(matchIdx / 2)]!.syncFromData();
    }

    this.onBracketChange?.(this.data);

    const conn = this.connectorMap.get(`${roundIdx}-${matchIdx}`);
    if (conn) {
      conn.setProgress(0);
      this.animEngine.animateProgress((p) => conn.setProgress(p), 0, 1, {
        duration: 700,
        ease: "inOut(3)",
      });
    }

    const isFinal = roundIdx === rounds.length - 1;
    if (isFinal && this.onChampion) {
      const card = this.roundCards[roundIdx]![matchIdx]!;
      this.onChampion({ team, roundIdx, matchIdx, side, card });
    }
  }

  destroy(): void {
    for (const c of this.connectors) c.destroy();
    for (const c of this.roundCards.flat()) c.destroy();
  }
}
