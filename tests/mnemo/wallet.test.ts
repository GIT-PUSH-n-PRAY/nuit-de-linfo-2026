import { describe, expect, it } from 'vitest'
import {
  FLOOR_CHIPS,
  START_CHIPS,
  collect,
  loadWallet,
  saveWallet,
  settle,
  spendHint,
} from '../../src/features/mnemo/core/wallet'

function memStorage(init: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(init))
  return {
    get length() {
      return m.size
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  }
}

const throwing = {
  getItem: () => {
    throw new Error('blocked')
  },
  setItem: () => {
    throw new Error('blocked')
  },
} as unknown as Storage

describe('wallet persistence', () => {
  it('starts with defaults', () => {
    expect(loadWallet(memStorage())).toEqual({ chips: START_CHIPS, carnet: [], jackpot: false })
  })
  it('survives corrupt JSON', () => {
    expect(loadWallet(memStorage({ 'mnemo.wallet.v1': '{nope' })).chips).toBe(START_CHIPS)
  })
  it('survives a throwing storage', () => {
    expect(loadWallet(throwing).chips).toBe(START_CHIPS)
    expect(() => saveWallet({ chips: 5, carnet: [], jackpot: false }, throwing)).not.toThrow()
  })
  it('round-trips', () => {
    const s = memStorage()
    saveWallet({ chips: 7, carnet: ['2012-crispr'], jackpot: true }, s)
    expect(loadWallet(s)).toEqual({ chips: 7, carnet: ['2012-crispr'], jackpot: true })
  })
})

describe('settle', () => {
  const w = { chips: 10, carnet: [], jackpot: false }
  it('pays 2:1 on a correct call', () => {
    expect(settle(w, 2, true).chips).toBe(14)
  })
  it('loses the stake on a wrong call', () => {
    expect(settle(w, 3, false).chips).toBe(7)
  })
  it('never drops below the floor', () => {
    expect(settle({ ...w, chips: FLOOR_CHIPS }, 3, false).chips).toBe(FLOOR_CHIPS)
  })
})

describe('hints and carnet', () => {
  it('a hint costs one chip but respects the floor', () => {
    expect(spendHint({ chips: 10, carnet: [], jackpot: false }).chips).toBe(9)
    expect(spendHint({ chips: FLOOR_CHIPS, carnet: [], jackpot: false }).chips).toBe(FLOOR_CHIPS)
  })
  it('collect dedupes', () => {
    const w = collect({ chips: 1, carnet: ['a'], jackpot: false }, ['a', 'b', 'b'])
    expect(w.carnet).toEqual(['a', 'b'])
  })
})
