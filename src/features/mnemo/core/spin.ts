import { POCKETS } from './years'
import { at } from './at'

const TAU = Math.PI * 2

/** Pointer positions, in radians clockwise from 12 o'clock. */
export const POINTER_DESKTOP = (3 * Math.PI) / 2 // 9 o'clock, faces the text
export const POINTER_COMPACT = Math.PI // 6 o'clock

export const SPIN_MS = 3600

/** Angle in [0, τ). */
export function normalize(a: number): number {
  return ((a % TAU) + TAU) % TAU
}

/** Center of pocket i, clockwise from 12 o'clock, with the wheel at rotation 0. */
export function pocketCenterAngle(i: number): number {
  return (i * TAU) / POCKETS
}

/**
 * Uniform pocket index. Default source is crypto.getRandomValues with
 * rejection sampling, so there is no modulo bias.
 */
export function randomIndex(rand: (maxExclusive: number) => number = cryptoInt): number {
  return rand(POCKETS)
}

function cryptoInt(maxExclusive: number): number {
  const buf = new Uint32Array(1)
  const limit = Math.floor(0x1_0000_0000 / maxExclusive) * maxExclusive
  let x: number
  do {
    crypto.getRandomValues(buf)
    x = at(buf, 0)
  } while (x >= limit)
  return x % maxExclusive
}

/**
 * Smallest wheel rotation R ≥ current + extraTurns·τ that puts pocket `target`
 * under the pointer: R + center(target) ≡ pointer (mod τ).
 */
export function landingRotation(
  current: number,
  target: number,
  pointer = 0,
  extraTurns = 5,
): number {
  const base = pointer - pocketCenterAngle(target)
  const min = current + extraTurns * TAU
  return base + TAU * Math.ceil((min - base) / TAU)
}

/** Which pocket sits under the pointer for a given wheel rotation. */
export function pocketAtPointer(rotation: number, pointer = 0): number {
  const a = normalize(pointer - rotation)
  return Math.round(a / (TAU / POCKETS)) % POCKETS
}

export function spinDurationMs(reducedMotion: boolean): number {
  return reducedMotion ? 0 : SPIN_MS
}

/** Deceleration curve for the wheel: fast start, long graceful stop. */
export function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4)
}
