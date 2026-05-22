import {
  Application,
  Graphics,
  Particle,
  ParticleContainer,
  type Container,
  type Renderer,
  type Texture,
} from 'pixi.js'

const DEFAULT_COLORS = [0xa63d79, 0xeeff59, 0xffb0dd, 0xfff5fa]
const COUNT = 150
const GRAVITY = 0.22
const DRAG = 0.985
const LIFETIME = 2800

let sharedTexture: Texture | null = null

function getParticleTexture(renderer: Renderer): Texture {
  if (sharedTexture) return sharedTexture
  const g = new Graphics()
  g.rect(0, 0, 6, 10)
  g.fill({ color: 0xffffff })
  sharedTexture = renderer.generateTexture({ target: g })
  g.destroy()
  return sharedTexture
}

interface ParticleItem {
  p: Particle
  vx: number
  vy: number
  vr: number
  born: number
}

export class ConfettiBurst {
  private readonly app: Application
  private readonly container: ParticleContainer
  private readonly items: ParticleItem[]
  private readonly started: number
  private dead = false
  private readonly tick: () => void

  constructor(
    app: Application,
    layer: Container,
    x: number,
    y: number,
    colors: number[] = DEFAULT_COLORS,
  ) {
    this.app = app
    this.started = performance.now()

    const texture = getParticleTexture(app.renderer)
    this.container = new ParticleContainer({
      dynamicProperties: { position: true, rotation: true, color: true },
    })
    this.container.position.set(x, y)
    layer.addChild(this.container)

    this.items = []
    for (let i = 0; i < COUNT; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = 3 + Math.random() * 9
      const p = new Particle({
        texture,
        x: 0,
        y: 0,
        scaleX: 0.35 + Math.random() * 0.55,
        scaleY: 0.25 + Math.random() * 0.45,
        rotation: Math.random() * Math.PI,
        tint: colors[(Math.random() * colors.length) | 0]!,
        alpha: 1,
        anchorX: 0.5,
        anchorY: 0.5,
      })
      this.items.push({
        p,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 5,
        vr: (Math.random() - 0.5) * 0.18,
        born: performance.now() + Math.random() * 120,
      })
      this.container.addParticle(p)
    }

    this.tick = () => this.update()
    app.ticker.add(this.tick)
  }

  private update(): void {
    if (this.dead) return
    const now = performance.now()
    let alive = 0

    for (const item of this.items) {
      const { p } = item
      if (now < item.born) {
        alive++
        continue
      }

      item.vx *= DRAG
      item.vy = item.vy * DRAG + GRAVITY
      p.x += item.vx
      p.y += item.vy
      p.rotation += item.vr

      const age = now - item.born
      const t = 1 - age / LIFETIME
      if (t <= 0) {
        p.alpha = 0
        continue
      }
      p.alpha = t
      alive++
    }

    if (alive === 0 || now - this.started > LIFETIME + 400) {
      this.destroy()
    }
  }

  destroy(): void {
    if (this.dead) return
    this.dead = true
    this.app.ticker.remove(this.tick)
    this.container.removeParticles()
    this.container.destroy({ children: true })
    this.container.parent?.removeChild(this.container)
  }
}
