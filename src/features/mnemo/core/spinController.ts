import { landingRotation, randomIndex, spinDurationMs } from './spin'
import { YEARS } from './years'
import { at } from './at'

/** What any wheel renderer (2D SVG or 3D three.js) must implement. */
export interface WheelView {
  /** Animate from one rotation to another; resolves when the ball has landed. */
  spinTo(from: number, to: number, durationMs: number): Promise<void>
  /** Jump to the end of the current animation (resolves the spinTo promise). */
  skip(): void
  /** Set rotation immediately (used on mount, resize, renderer swap). */
  setRotation(rotation: number): void
}

export type SpinState = 'idle' | 'spinning' | 'landed'

type Options = {
  pointer: () => number
  reduced: () => boolean
  rand?: (maxExclusive: number) => number
}

/**
 * The result is decided first (crypto RNG), then the view animates to it.
 * Framework-free so the museum can reuse it outside React.
 */
export class SpinController {
  state: SpinState = 'idle'
  year: number | null = null
  index: number | null = null
  rotation = 0
  private listeners = new Set<() => void>()
  private view: WheelView
  private opts: Options

  constructor(view: WheelView, opts: Options) {
    this.view = view
    this.opts = opts
  }

  setView(view: WheelView) {
    this.view = view
    view.setRotation(this.rotation)
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private emit() {
    for (const fn of this.listeners) fn()
  }

  /** Returns a promise of the landed year, or null if a spin is already running. */
  spin(): Promise<number> | null {
    if (this.state === 'spinning') return null
    const index = randomIndex(this.opts.rand)
    const from = this.rotation
    const to = landingRotation(from, index, this.opts.pointer())
    this.state = 'spinning'
    this.index = index
    this.year = null
    this.emit()
    return this.view.spinTo(from, to, spinDurationMs(this.opts.reduced())).then(() => {
      this.rotation = to
      this.state = 'landed'
      this.year = at(YEARS, index)
      this.emit()
      return this.year
    })
  }

  skip() {
    if (this.state === 'spinning') this.view.skip()
  }
}
