import { describe, expect, it } from 'vitest'
import { landingRotation, normalize, POINTER_COMPACT, POINTER_DESKTOP } from '../../src/features/mnemo/core/spin'
import { POCKETS } from '../../src/features/mnemo/core/years'
import {
  BALL_RADIUS,
  ballAt,
  BOWL_IN,
  pocketAtLocal,
  POCKET_R,
  surfaceY,
  toXZ,
  TRACK_R,
} from '../../src/features/mnemo/engine/ballPath'

const TAU = Math.PI * 2
const close = (a: number, b: number) => expect(Math.abs(normalize(a) - normalize(b)) % TAU).toBeLessThan(1e-9)

/** Rotate a world point into the rotor frame (rotor.rotation.y = -rotation). */
function toRotorLocal(x: number, z: number, rotation: number): [number, number] {
  // Inverse of a Y rotation by -rotation is a Y rotation by +rotation.
  const c = Math.cos(rotation)
  const s = Math.sin(rotation)
  return [x * c + z * s, -x * s + z * c]
}

describe('3D ball path', () => {
  it('starts on the outer track and ends in the pocket under the pointer', () => {
    for (const p of [POINTER_DESKTOP, POINTER_COMPACT, 0]) {
      expect(ballAt(0, p).r).toBeCloseTo(TRACK_R)
      const end = ballAt(1, p)
      close(end.angle, p)
      expect(end.r).toBeCloseTo(POCKET_R)
      expect(end.y).toBeCloseTo(surfaceY(POCKET_R) + BALL_RADIUS)
    }
  })

  it('clamps t and never goes below the surface', () => {
    for (let t = -0.2; t <= 1.2; t += 0.01) {
      const b = ballAt(t, 1)
      expect(b.y).toBeGreaterThanOrEqual(surfaceY(b.r) + BALL_RADIUS - 1e-12)
      expect(b.r).toBeLessThanOrEqual(TRACK_R + 1e-12)
      expect(b.r).toBeGreaterThanOrEqual(POCKET_R - 1e-12)
    }
  })

  it('the bowl rises outward from the rotor', () => {
    expect(surfaceY(BOWL_IN)).toBeGreaterThan(surfaceY(BOWL_IN - 0.01))
    expect(surfaceY(TRACK_R)).toBeGreaterThan(surfaceY(BOWL_IN))
  })

  it('pocketAtLocal inverts toXZ for every pocket', () => {
    for (let i = 0; i < POCKETS; i++) {
      const [x, z] = toXZ((i * TAU) / POCKETS, POCKET_R)
      expect(pocketAtLocal(x, z)).toBe(i)
    }
  })

  it('for every pocket and pointer, the landed ball sits in the target pocket of the rotor', () => {
    for (const p of [POINTER_DESKTOP, POINTER_COMPACT]) {
      for (let target = 0; target < POCKETS; target++) {
        const rot = landingRotation(1.234, target, p)
        const end = ballAt(1, p)
        const [x, z] = toXZ(end.angle, end.r)
        const [lx, lz] = toRotorLocal(x, z, rot)
        expect(pocketAtLocal(lx, lz)).toBe(target)
      }
    }
  })
})
