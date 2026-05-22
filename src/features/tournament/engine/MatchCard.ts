import { Container, Graphics, Text } from 'pixi.js'
import type { BracketMatch, TeamSide } from '../types/bracket'
import type { PixiTheme } from '../types/theme'

const PAD = 10

export interface MatchRow {
  row: Container
  name: Text
  side: TeamSide
}

export interface MatchCardOptions {
  w: number
  h: number
  match: BracketMatch
  theme: PixiTheme
  roundLabel: string
  onPickTeam: (side: TeamSide) => void
}

export class MatchCard extends Container {
  readonly matchData: BracketMatch
  theme: PixiTheme
  cardW: number
  cardH: number
  layoutX = 0
  layoutY = 0
  readonly glitchRoot: Container
  readonly rowA: MatchRow
  readonly rowB: MatchRow
  readonly glowRing: Graphics

  private readonly body: Container
  private readonly bg: Graphics
  private readonly labelText: Text
  private readonly scoreText: Text
  private readonly onPickTeam: (side: TeamSide) => void

  constructor(opts: MatchCardOptions) {
    super()
    const { w, h, match, theme, roundLabel, onPickTeam } = opts

    this.matchData = match
    this.theme = theme
    this.cardW = w
    this.cardH = h
    this.onPickTeam = onPickTeam

    this.eventMode = 'static'
    this.cursor = 'default'

    this.body = new Container()
    this.glitchRoot = this.body
    this.addChild(this.body)

    this.bg = new Graphics()
    this.drawBackground(theme.cardFill, theme.cardStroke, 0.55)
    this.body.addChild(this.bg)

    this.glowRing = new Graphics()
    this.drawGlowRing(0.35)
    this.body.addChild(this.glowRing)

    const rowH = (h - 28) / 2
    this.rowA = this.makeRow(0, rowH, w, 'A')
    this.rowB = this.makeRow(rowH + 4, rowH, w, 'B')

    this.labelText = new Text({
      text: roundLabel,
      style: {
        fontFamily: 'IBM Plex Mono, ui-monospace, monospace',
        fontSize: 10,
        fill: theme.pink,
        letterSpacing: 1,
      },
    })
    this.labelText.alpha = 0.85
    this.labelText.position.set(PAD, h - 16)
    this.body.addChild(this.labelText)

    this.scoreText = new Text({
      text: this.formatScore(match),
      style: {
        fontFamily: 'IBM Plex Mono, ui-monospace, monospace',
        fontSize: 11,
        fill: theme.text,
      },
    })
    this.scoreText.anchor.set(0.5, 0)
    this.scoreText.position.set(w / 2, h / 2 - 6)
    this.body.addChild(this.scoreText)

    this.syncFromData()
  }

  private drawBackground(fill: number, stroke: number, strokeAlpha: number): void {
    const { cardW: w, cardH: h } = this
    this.bg.clear()
    this.bg.roundRect(0, 0, w, h, 12)
    this.bg.fill({ color: fill, alpha: 1 })
    this.bg.stroke({ width: 1.5, color: stroke, alpha: strokeAlpha })
  }

  private drawGlowRing(alphaMul: number): void {
    const { cardW: w, cardH: h, theme } = this
    this.glowRing.clear()
    this.glowRing.roundRect(-2, -2, w + 4, h + 4, 14)
    this.glowRing.stroke({ width: 3, color: theme.primary, alpha: 0.28 * alphaMul })
    this.glowRing.roundRect(-1, -1, w + 2, h + 2, 13)
    this.glowRing.stroke({ width: 2, color: theme.accent, alpha: 0.38 * alphaMul })
  }

  private makeRow(y: number, rowH: number, w: number, side: TeamSide): MatchRow {
    const row = new Container()
    row.position.set(0, y)
    row.eventMode = 'static'
    row.cursor = 'pointer'

    const hit = new Graphics()
    hit.roundRect(PAD, 0, w - PAD * 2, rowH, 8)
    hit.fill({ color: 0xffffff, alpha: 0.001 })
    row.addChild(hit)

    const name = new Text({
      text: '',
      style: {
        fontFamily: 'IBM Plex Sans, system-ui, sans-serif',
        fontSize: 13,
        fill: this.theme.text,
        fontWeight: '600',
      },
    })
    name.position.set(PAD + 6, rowH / 2 - 7)
    row.addChild(name)

    row.on('pointerover', () => {
      this.emit('hover', { active: true })
    })
    row.on('pointerout', () => {
      this.emit('hover', { active: false })
    })
    row.on('pointertap', () => {
      this.onPickTeam(side)
    })

    this.body.addChild(row)
    return { row, name, side }
  }

  private formatScore(m: BracketMatch): string {
    const { a, b } = m.score
    if (a == null || b == null) return '— : —'
    return `${a} : ${b}`
  }

  syncFromData(): void {
    const m = this.matchData
    const t = this.theme
    const dim = t.textDim

    this.rowA.name.text = m.teamA ?? 'TBD'
    this.rowB.name.text = m.teamB ?? 'TBD'
    this.scoreText.text = this.formatScore(m)

    const styleFor = (team: string | null): number => {
      if (!team) return dim
      if (m.winner && m.winner === team) return t.accent
      if (m.winner && m.winner !== team) return dim
      return t.text
    }

    this.rowA.name.style.fill = styleFor(m.teamA)
    this.rowB.name.style.fill = styleFor(m.teamB)
  }

  setLayout(x: number, y: number): void {
    this.layoutX = x
    this.layoutY = y
    this.position.set(x, y)
  }

  setDimensions(w: number, h: number): void {
    this.cardW = w
    this.cardH = h
    const rowH = (h - 28) / 2
    this.rowA.row.position.set(0, 0)
    this.rowB.row.position.set(0, rowH + 4)
    this.resizeRowHit(this.rowA, rowH, w)
    this.resizeRowHit(this.rowB, rowH, w)
    this.labelText.position.set(PAD, h - 16)
    this.scoreText.position.set(w / 2, h / 2 - 6)
    this.drawBackground(this.theme.cardFill, this.theme.cardStroke, 0.55)
    this.drawGlowRing(0.35)
  }

  applyTheme(theme: PixiTheme): void {
    this.theme = theme
    this.drawBackground(theme.cardFill, theme.cardStroke, 0.55)
    this.drawGlowRing(0.35)
    this.labelText.style.fill = theme.pink
    this.scoreText.style.fill = theme.text
    this.syncFromData()
  }

  private resizeRowHit(rowObj: MatchRow, rowH: number, w: number): void {
    const hit = rowObj.row.children[0] as Graphics
    hit.clear()
    hit.roundRect(PAD, 0, w - PAD * 2, rowH, 8)
    hit.fill({ color: 0xffffff, alpha: 0.001 })
    rowObj.name.position.set(PAD + 6, rowH / 2 - 7)
  }
}
