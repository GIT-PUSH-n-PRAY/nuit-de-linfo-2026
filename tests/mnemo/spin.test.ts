import { describe, expect, it } from 'vitest'
import {
  POINTER_DESKTOP,
  landingRotation,
  normalize,
  pocketCenterAngle,
  randomIndex,
  spinDurationMs,
} from '../../src/features/mnemo/core/spin'
import { POCKETS, YEARS } from '../../src/features/mnemo/core/years'

const TAU = Math.PI * 2

describe('years', () => {
  it('has 41 pockets from 2006 to 2046', () => {
    expect(YEARS).toHaveLength(41)
    expect(YEARS[0]).toBe(2006)
    expect(YEARS[40]).toBe(2046)
  })
})

describe('landingRotation', () => {
  const starts = [0, 1.3, -7, 100]
  const pointers = [0, Math.PI, POINTER_DESKTOP]

  it('puts every target pocket exactly under the pointer', () => {
    for (const p of pointers)
      for (const c of starts)
        for (let i = 0; i < POCKETS; i++) {
          const r = landingRotation(c, i, p)
          const diff = normalize(r + pocketCenterAngle(i) - p)
          expect(Math.min(diff, TAU - diff)).toBeLessThan(1e-9)
        }
  })

  it('always spins forward at least the extra turns', () => {
    for (const c of starts)
      for (let i = 0; i < POCKETS; i++) {
        const r = landingRotation(c, i, 0, 5)
        expect(r - c).toBeGreaterThanOrEqual(5 * TAU - 1e-9)
        expect(r - c).toBeLessThan(6 * TAU + 1e-9)
      }
  })
})

describe('randomIndex', () => {
  it('uses the injected source', () => {
    expect(randomIndex(() => 40)).toBe(40)
  })

  it('is roughly uniform with crypto', () => {
    const buckets = new Array(POCKETS).fill(0)
    for (let k = 0; k < 41_000; k++) buckets[randomIndex()]++
    for (const b of buckets) {
      expect(b).toBeGreaterThan(800)
      expect(b).toBeLessThan(1200)
    }
  })
})

describe('spinDurationMs', () => {
  it('is instant under reduced motion', () => {
    expect(spinDurationMs(true)).toBe(0)
    expect(spinDurationMs(false)).toBeGreaterThan(2000)
    expect(spinDurationMs(false)).toBeLessThanOrEqual(4000)
  })
})
