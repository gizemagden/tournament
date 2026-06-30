import { Application, Container, Graphics } from "pixi.js";
import { getConfettiColors, getPixiTheme } from "@/lib/theme";
import type { BracketDefinition } from "../types/bracket";
import type { ChampionPayload, TournamentEngineOptions } from "../types/engine";
import type { ThemeMode } from "../types/theme";
import { AnimationEngine } from "./AnimationEngine";
import { BracketManager } from "./BracketManager";
import { ConfettiBurst } from "./ConfettiBurst";

/**
 * Framework-agnostic Pixi shell: grid, pan/zoom, bracket layout.
 * React mounts this via {@link useTournamentEngine} — keep DOM out of this class.
 */
export class TournamentEngine {
  private readonly host: HTMLElement;
  private readonly bracketData: BracketDefinition;
  private themeMode: ThemeMode;
  private readonly onChampion: (payload: ChampionPayload) => void;
  private readonly onBracketChange: (bracket: BracketDefinition) => void;
  private readonly onRequestScore: TournamentEngineOptions["onRequestScore"];
  private readonly readOnly: boolean;

  private app: Application | null = null;
  private readonly world = new Container();
  private readonly bgGrid = new Graphics();
  private gridOffset = 0;
  private introPlayed = false;
  private readonly animEngine = new AnimationEngine();
  private bracket: BracketManager | null = null;
  private bracketCenter = { cx: 0, cy: 0 };
  private readonly celebrationLayer = new Container();
  private confetti: ConfettiBurst | null = null;

  private lineLayer!: Container;
  private cardLayer!: Container;
  private onResize?: () => void;

  private minScale = 0.35;
  private maxScale = 2.25;
  private scale = 0.9;
  private disposed = false;

  private readonly drag = {
    active: false,
    id: null as number | null,
    last: { x: 0, y: 0 },
  };

  private readonly canvasPadding = 20;

  constructor(
    host: HTMLElement,
    bracketData: BracketDefinition,
    opts: TournamentEngineOptions,
  ) {
    this.host = host;
    this.bracketData = bracketData;
    this.themeMode = opts.themeMode;
    this.onChampion = opts.onChampion ?? (() => {});
    this.onBracketChange = opts.onBracketChange ?? (() => {});
    this.onRequestScore = opts.onRequestScore;
    this.readOnly = opts.readOnly ?? false;
  }

  isReady(): boolean {
    return !!this.app?.renderer;
  }

  async init(): Promise<void> {
    const pixiTheme = getPixiTheme(this.themeMode);
    this.app = new Application();

    await this.app.init({
      background: pixiTheme.bg,
      resizeTo: this.host,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });

    if (this.disposed) {
      this.teardownPixiApp();
      return;
    }

    this.host.appendChild(this.app.canvas);
    this.app.stage.eventMode = "static";
    this.app.stage.hitArea = this.app.screen;

    this.lineLayer = new Container();
    this.cardLayer = new Container();

    this.world.addChild(this.lineLayer);
    this.world.addChild(this.cardLayer);
    this.app.stage.addChildAt(this.bgGrid, 0);
    this.app.stage.addChild(this.world);
    this.app.stage.addChild(this.celebrationLayer);

    this.bracket = new BracketManager({
      cardLayer: this.cardLayer,
      lineLayer: this.lineLayer,
      data: this.bracketData,
      screenWidth: this.app.screen.width,
      screenHeight: this.app.screen.height,
      animEngine: this.animEngine,
      readOnly: this.readOnly,
      onBracketChange: (nextBracket) => this.onBracketChange(nextBracket),
      onChampion: (payload) => this.playTournamentWin(payload),
      onRequestScore: this.onRequestScore,
    });

    this.layoutWorld();
    if (!this.introPlayed) {
      this.playIntro();
      this.introPlayed = true;
    }

    this.app.ticker.add(this.tickGrid, this);
    this.onResize = () => this.layoutWorld();
    window.addEventListener("resize", this.onResize);
    this.setupPanZoom();
  }

  private teardownPixiApp(): void {
    const app = this.app;
    if (!app?.renderer) return;
    app.ticker.remove(this.tickGrid, this);
    app.destroy(true, { children: true });
    this.app = null;
  }

  private readonly tickGrid = (): void => {
    this.gridOffset = (this.gridOffset + 0.35) % 48;
    this.drawGrid();
  };

  private drawGrid(): void {
    if (!this.app?.renderer) return;
    const g = this.bgGrid;
    const sw = this.app.screen.width;
    const sh = this.app.screen.height;
    g.clear();
    const step = 48;
    const ox = this.gridOffset % step;
    for (let x = -step; x < sw + step; x += step) {
      const gx = x + ox;
      g.moveTo(gx, 0);
      g.lineTo(gx, sh);
    }
    const oy = (this.gridOffset * 0.35) % step;
    for (let y = -step; y < sh + step; y += step) {
      const gy = y + oy;
      g.moveTo(0, gy);
      g.lineTo(sw, gy);
    }
    const gridColor = getPixiTheme(this.themeMode).grid;
    g.stroke({ width: 1, color: gridColor, alpha: 0.1 });
  }

  applyTheme(mode: ThemeMode): void {
    this.themeMode = mode;
    const pixiTheme = getPixiTheme(mode);
    this.bracketData.theme = pixiTheme;
    this.bracket?.applyTheme(pixiTheme);
    if (!this.app?.renderer) return;
    this.app.renderer.background.color = pixiTheme.bg;
    this.drawGrid();
  }

  submitScore(
    roundIdx: number,
    matchIdx: number,
    scoreA: number,
    scoreB: number,
  ): void {
    this.bracket?.submitScore(roundIdx, matchIdx, scoreA, scoreB);
  }

  private layoutWorld(): void {
    if (!this.app?.renderer || !this.bracket) return;
    const b = this.bracket.layout(
      this.app.screen.width,
      this.app.screen.height,
    );
    this.bracketCenter = { cx: b.cx, cy: b.cy };

    const fitScale = this.getFitScale(b.width, b.height);
    this.scale = fitScale;

    this.world.pivot.set(b.cx, b.cy);
    this.world.position.set(
      this.app.screen.width / 2,
      this.app.screen.height / 2,
    );
    this.world.scale.set(this.scale);
    this.drawGrid();
  }

  private getFitScale(contentWidth: number, contentHeight: number): number {
    if (!this.app?.renderer) return this.scale;

    const availableWidth = Math.max(
      1,
      this.app.screen.width - this.canvasPadding * 2,
    );
    const availableHeight = Math.max(
      1,
      this.app.screen.height - this.canvasPadding * 2,
    );
    const fitX = availableWidth / Math.max(1, contentWidth);
    const fitY = availableHeight / Math.max(1, contentHeight);

    return Math.min(this.maxScale, Math.min(fitX, fitY));
  }

  private playIntro(): void {
    if (!this.bracket) return;
    this.animEngine.playEntry(this.bracket.getFlatCardsLeftToRight(), {
      staggerMs: 65,
      slide: 40,
      duration: 560,
    });
  }

  private playTournamentWin(payload: ChampionPayload): void {
    if (!this.app?.renderer || !this.bracket) return;

    const { side, card } = payload;
    const sw = this.app.screen.width;
    const sh = this.app.screen.height;
    const { cx, cy } = this.bracketCenter;
    const focusX = card.layoutX + card.cardW / 2;
    const focusY = card.layoutY + card.cardH / 2;

    this.onChampion(payload);

    this.animEngine.playTournamentWin({
      world: this.world,
      finalCard: card,
      allCards: this.bracket.getFlatCardsLeftToRight(),
      winnerSide: side,
      focusX,
      focusY,
      bracketCx: cx,
      bracketCy: cy,
      screenW: sw,
      screenH: sh,
      getScale: () => this.scale,
      setScale: (s) => {
        this.scale = s;
      },
    });

    window.setTimeout(() => {
      if (!this.app?.renderer) return;
      const gx = this.world.position.x + (focusX - cx) * this.scale;
      const gy = this.world.position.y + (focusY - cy) * this.scale;
      this.confetti?.destroy();
      this.confetti = new ConfettiBurst(
        this.app,
        this.celebrationLayer,
        gx,
        gy,
        getConfettiColors(this.themeMode),
      );
    }, 400);
  }

  private setupPanZoom(): void {
    if (!this.app?.canvas) return;
    const canvas = this.app.canvas;

    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.92 : 1.08;
        const oldScale = this.scale;
        let next = oldScale * delta;
        next = Math.min(this.maxScale, Math.max(this.minScale, next));

        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        const wx = (mx - this.world.position.x) / oldScale + this.world.pivot.x;
        const wy = (my - this.world.position.y) / oldScale + this.world.pivot.y;

        this.scale = next;
        this.world.scale.set(next);
        this.world.position.x = mx - (wx - this.world.pivot.x) * next;
        this.world.position.y = my - (wy - this.world.pivot.y) * next;
      },
      { passive: false },
    );

    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      this.drag.active = true;
      this.drag.id = e.pointerId;
      this.drag.last = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!this.drag.active || e.pointerId !== this.drag.id) return;
      const dx = e.clientX - this.drag.last.x;
      const dy = e.clientY - this.drag.last.y;
      this.drag.last = { x: e.clientX, y: e.clientY };
      this.world.position.x += dx;
      this.world.position.y += dy;
    });

    const end = (e: PointerEvent) => {
      if (e.pointerId !== this.drag.id) return;
      this.drag.active = false;
      this.drag.id = null;
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
  }

  destroy(): void {
    this.disposed = true;

    if (this.onResize) {
      window.removeEventListener("resize", this.onResize);
      this.onResize = undefined;
    }

    this.bracket?.destroy();
    this.bracket = null;
    this.confetti?.destroy();
    this.confetti = null;
    this.animEngine.destroy();

    if (this.app?.ticker) {
      this.app.ticker.remove(this.tickGrid, this);
    }

    if (this.app?.renderer) {
      this.app.destroy(true, { children: true });
      this.app = null;
    }
  }
}
