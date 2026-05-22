import { animate, spring } from 'animejs'
import type { Container, Graphics } from 'pixi.js'
import type { TeamSide } from '../types/bracket'
import type { MatchCard } from './MatchCard'

interface Animatable {
  cancel?: () => void
  then?: (cb: () => void) => Promise<unknown>
}

export interface TournamentWinOptions {
  world: Container
  finalCard: MatchCard
  allCards: MatchCard[]
  winnerSide: TeamSide
  focusX: number
  focusY: number
  bracketCx: number
  bracketCy: number
  screenW: number
  screenH: number
  getScale: () => number
  setScale: (scale: number) => void
}

export class AnimationEngine {
  private readonly active = new Set<Animatable>()

  playEntry(
    cards: MatchCard[],
    options: { duration?: number; staggerMs?: number; slide?: number } = {},
  ): Animatable | undefined {
    const { duration = 520, staggerMs = 72, slide = 36 } = options
    const anims: Animatable[] = []

    cards.forEach((card, index) => {
      card.alpha = 0
      card.x = card.layoutX - slide
      const a = animate(card, {
        alpha: 1,
        x: card.layoutX,
        duration,
        delay: index * staggerMs,
        ease: 'out(3)',
      }) as Animatable
      this.active.add(a)
      anims.push(a)
    })

    return anims[anims.length - 1]
  }

  animateProgress(
    onProgress: (value: number) => void,
    from: number,
    to: number,
    params: { duration?: number; ease?: string; onComplete?: () => void } = {},
  ): Animatable {
    const { duration = 640, ease = 'inOut(3)', onComplete } = params
    const state = { v: from }
    const anim = animate(state, {
      v: to,
      duration,
      ease,
      onUpdate: () => onProgress(state.v),
      onComplete: () => onComplete?.(),
    }) as Animatable
    this.active.add(anim)
    anim.then?.(() => this.active.delete(anim))
    return anim
  }

  playCardHover(card: MatchCard, active: boolean): void {
    const scale = active ? 1.04 : 1
    const glow = active ? 0.95 : 0.35
    animate(card, {
      scaleX: scale,
      scaleY: scale,
      duration: active ? 220 : 380,
      ease: active ? 'out(3)' : 'in(3)',
    })
    if (card.glowRing) {
      animate(card.glowRing as Graphics, {
        alpha: glow,
        duration: active ? 200 : 400,
        ease: 'out(2)',
      })
    }
  }

  playGlitch(glitchRoot: Container): Promise<void> {
    const baseX = glitchRoot.x
    const baseY = glitchRoot.y
    const steps = [
      { x: baseX + 3, y: baseY - 1, duration: 40 },
      { x: baseX - 4, y: baseY + 2, duration: 35 },
      { x: baseX + 2, y: baseY + 1, duration: 35 },
      { x: baseX, y: baseY, duration: 80 },
    ]

    let chain: Promise<void> = Promise.resolve()
    for (const step of steps) {
      chain = chain.then(
        () =>
          new Promise<void>((resolve) => {
            const a = animate(glitchRoot, {
              x: step.x,
              y: step.y,
              duration: step.duration,
              ease: 'linear',
              onComplete: () => resolve(),
            }) as Animatable
            this.active.add(a)
          }),
      )
    }

    return chain.then(() => {
      glitchRoot.position.set(0, 0)
    })
  }

  playTournamentWin(opts: TournamentWinOptions): Animatable {
    const {
      world,
      finalCard,
      allCards,
      winnerSide,
      focusX,
      focusY,
      bracketCx,
      bracketCy,
      screenW,
      screenH,
      getScale,
      setScale,
    } = opts

    const otherCards = allCards.filter((c) => c !== finalCard)
    const startScale = getScale()
    const targetScale = Math.min(2.25, Math.max(startScale * 1.35, 1.05))
    const endX = screenW / 2 - (focusX - bracketCx) * targetScale
    const endY = screenH / 2 - (focusY - bracketCy) * targetScale

    const cam = { scale: startScale, px: world.position.x, py: world.position.y }

    const camAnim = animate(cam, {
      scale: targetScale,
      px: endX,
      py: endY,
      duration: 800,
      ease: 'inOut(3)',
      onUpdate: () => {
        setScale(cam.scale)
        world.scale.set(cam.scale)
        world.position.set(cam.px, cam.py)
      },
    }) as Animatable
    this.active.add(camAnim)

    for (const card of otherCards) {
      const a = animate(card, { alpha: 0.28, duration: 800, ease: 'out(2)' }) as Animatable
      this.active.add(a)
    }

    const winnerRow = winnerSide === 'A' ? finalCard.rowA.row : finalCard.rowB.row
    const rowBase = { sx: 1, sy: 1 }
    const rowPulse = animate(rowBase, {
      sx: 1.08,
      sy: 1.08,
      duration: 520,
      delay: 350,
      ease: spring({ stiffness: 220, damping: 16 }),
      onUpdate: () => winnerRow.scale.set(rowBase.sx, rowBase.sy),
      onComplete: () => {
        const settle = animate(rowBase, {
          sx: 1,
          sy: 1,
          duration: 380,
          ease: 'out(3)',
          onUpdate: () => winnerRow.scale.set(rowBase.sx, rowBase.sy),
        }) as Animatable
        this.active.add(settle)
      },
    }) as Animatable
    this.active.add(rowPulse)

    const cardPulse = animate(finalCard, {
      scaleX: 1.06,
      scaleY: 1.06,
      duration: 520,
      delay: 300,
      ease: spring({ stiffness: 200, damping: 18 }),
      onComplete: () => {
        const settle = animate(finalCard, {
          scaleX: 1,
          scaleY: 1,
          duration: 400,
          ease: 'out(3)',
        }) as Animatable
        this.active.add(settle)
      },
    }) as Animatable
    this.active.add(cardPulse)

    const glow = animate(finalCard.glowRing, {
      alpha: 1,
      duration: 600,
      delay: 200,
      ease: 'out(2)',
    }) as Animatable
    this.active.add(glow)

    return camAnim
  }

  destroy(): void {
    for (const a of this.active) {
      a.cancel?.()
    }
    this.active.clear()
  }
}
