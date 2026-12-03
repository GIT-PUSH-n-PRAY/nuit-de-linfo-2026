import { easeOutQuart } from '../core/spin'
import type { WheelView } from '../core/spinController'
import { BALL_POCKET_R, BALL_TRACK_R } from './WheelSvg'

const TAU = Math.PI * 2
const BALL_TURNS = 4

type Els = {
  rotor: SVGGElement
  ball: SVGGElement
  ballDot: SVGCircleElement
  pointer: () => number
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

/**
 * Animates the SVG wheel by writing transforms directly (no React renders per
 * frame). The rAF loop only runs during a spin.
 */
export function createSvgWheelView(els: Els): WheelView & { dispose(): void } {
  let raf = 0
  let finish: (() => void) | null = null

  const setRotor = (r: number) => {
    els.rotor.style.transform = `rotate(${r}rad)`
  }
  const setBall = (angle: number, radius: number) => {
    els.ball.style.opacity = '1'
    els.ball.style.transform = `rotate(${angle}rad)`
    els.ballDot.setAttribute('cy', String(-radius))
  }

  return {
    setRotation(r) {
      setRotor(r)
      // Called on mount and when the 2D wheel takes over from the 3D one:
      // a ball from an earlier spin would sit in the wrong place, so hide it.
      els.ball.style.opacity = '0'
    },

    spinTo(from, to, durationMs) {
      cancelAnimationFrame(raf)
      const pointer = els.pointer()
      return new Promise<void>((resolve) => {
        finish = () => {
          cancelAnimationFrame(raf)
          setRotor(to)
          setBall(pointer, BALL_POCKET_R)
          finish = null
          resolve()
        }
        if (durationMs <= 0) return finish()

        const start = performance.now()
        const frame = (now: number) => {
          const t = Math.min(1, (now - start) / durationMs)
          setRotor(from + (to - from) * easeOutQuart(t))
          // Ball runs counter-clockwise on the outer track, then drops in.
          const ballAngle = pointer + BALL_TURNS * TAU * (1 - easeOutQuart(Math.min(1, t * 1.08)))
          const drop = t < 0.68 ? 0 : easeInOut((t - 0.68) / 0.32)
          setBall(ballAngle, BALL_TRACK_R + (BALL_POCKET_R - BALL_TRACK_R) * drop)
          if (t < 1) raf = requestAnimationFrame(frame)
          else finish?.()
        }
        raf = requestAnimationFrame(frame)
      })
    },

    skip() {
      finish?.()
    },

    dispose() {
      cancelAnimationFrame(raf)
    },
  }
}
