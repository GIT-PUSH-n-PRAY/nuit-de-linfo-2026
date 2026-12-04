import { easeOutQuart, normalize } from '../core/spin'
import { POCKETS } from '../core/years'

/**
 * Pure maths for the 3D ball, kept out of the three.js module so it is unit-tested.
 * World units: 1 = 500 SVG units. Angles are clockwise from 12 o'clock as seen
 * from above, like everywhere else in the feature.
 */
const TAU = Math.PI * 2
export const BALL_RADIUS = 0.03
export const TRACK_R = 0.99 // ball track on the static bowl
export const POCKET_R = 0.708 // resting radius inside a pocket
export const BOWL_IN = 0.905 // where the bowl meets the rotor
const BOWL_IN_Y = 0.05
const BOWL_SLOPE = 0.09 / 0.14
const POCKET_FLOOR = 0.0
const TURNS = 4
const DROP_AT = 0.66

/** Height of the surface the ball rolls on, at radius r. */
export function surfaceY(r: number): number {
  if (r >= BOWL_IN) return BOWL_IN_Y + (r - BOWL_IN) * BOWL_SLOPE
  return POCKET_FLOOR
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

/**
 * Ball state at normalized time t in [0, 1]: counter-clockwise orbit on the
 * track, a spiral drop over the last third with decaying bounces, and at t = 1
 * exactly the pointer angle on the pocket radius.
 */
export function ballAt(t: number, pointer: number): { angle: number; r: number; y: number } {
  const tt = Math.min(1, Math.max(0, t))
  const angle = pointer + TURNS * TAU * (1 - easeOutQuart(Math.min(1, tt * 1.08)))
  const u = tt < DROP_AT ? 0 : easeInOut((tt - DROP_AT) / (1 - DROP_AT))
  const r = TRACK_R + (POCKET_R - TRACK_R) * u
  const bounce = u > 0 && u < 1 ? 0.045 * Math.abs(Math.sin(u * Math.PI * 5)) * (1 - u) ** 2 : 0
  return { angle, r, y: surfaceY(r) + BALL_RADIUS + bounce }
}

/** World position of a clockwise angle at radius r (top of the screen = -Z). */
export function toXZ(angle: number, r: number): [number, number] {
  return [r * Math.sin(angle), -r * Math.cos(angle)]
}

/** Pocket index under a point given in the rotor's own (local) frame. */
export function pocketAtLocal(x: number, z: number): number {
  const a = normalize(Math.atan2(x, -z))
  return Math.round(a / (TAU / POCKETS)) % POCKETS
}
