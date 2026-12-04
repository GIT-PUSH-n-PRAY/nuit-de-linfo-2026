import { describe, expect, it, vi } from 'vitest'
import { KONAMI, konamiDetector } from '../../src/features/mnemo/core/konami'
import { FADE_MS, IDLE_GRACE_MS, MEMORY_FLOOR, memoryLevel, memoryWords } from '../../src/features/mnemo/core/memory'
import { AVATARS, defaultPrefs, loadPrefs, savePrefs } from '../../src/features/mnemo/core/prefs'
import { Sound, rattleTimes } from '../../src/features/mnemo/core/sound'
import { markJackpot, type Wallet } from '../../src/features/mnemo/core/wallet'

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

describe('konamiDetector', () => {
  it('fires once the whole sequence is typed', () => {
    const hit = vi.fn()
    const press = konamiDetector(hit)
    KONAMI.slice(0, -1).forEach(press)
    expect(hit).not.toHaveBeenCalled()
    press('a')
    expect(hit).toHaveBeenCalledTimes(1)
  })

  it('accepts upper-case B and A (caps lock)', () => {
    const hit = vi.fn()
    const press = konamiDetector(hit)
    KONAMI.forEach((k) => press(k.length === 1 ? k.toUpperCase() : k))
    expect(hit).toHaveBeenCalledTimes(1)
  })

  it('restarts on a wrong key, and a stray ArrowUp can start a new run', () => {
    const hit = vi.fn()
    const press = konamiDetector(hit)
    ;['ArrowUp', 'ArrowUp', 'x'].forEach(press)
    ;['ArrowUp', 'ArrowUp', 'ArrowUp'].forEach(press) // still a valid start
    KONAMI.slice(2).forEach(press)
    expect(hit).toHaveBeenCalledTimes(0) // three Ups then Down…: the run restarted at the 3rd Up
    KONAMI.forEach(press)
    expect(hit).toHaveBeenCalledTimes(1)
  })

  it('fires again on a second full sequence (toggle back)', () => {
    const hit = vi.fn()
    const press = konamiDetector(hit)
    KONAMI.forEach(press)
    KONAMI.forEach(press)
    expect(hit).toHaveBeenCalledTimes(2)
  })
})

describe('memory meter', () => {
  it('stays full during the grace period', () => {
    expect(memoryLevel(0)).toBe(1)
    expect(memoryLevel(IDLE_GRACE_MS)).toBe(1)
    expect(memoryLevel(Number.NaN)).toBe(1)
  })

  it('fades linearly, then holds at the floor (never punitive)', () => {
    const half = memoryLevel(IDLE_GRACE_MS + FADE_MS / 2)
    expect(half).toBeCloseTo(1 - (1 - MEMORY_FLOOR) / 2)
    expect(memoryLevel(IDLE_GRACE_MS + FADE_MS)).toBeCloseTo(MEMORY_FLOOR)
    expect(memoryLevel(10 * 60 * 60_000)).toBeCloseTo(MEMORY_FLOOR)
  })

  it('has words for screen readers', () => {
    expect(memoryWords(1)).toBe('Souvenirs nets')
    expect(memoryWords(0.8)).toMatch(/pâlissent/)
    expect(memoryWords(0.5)).toMatch(/flous/)
    expect(memoryWords(MEMORY_FLOOR)).toMatch(/effacés/)
  })
})

describe('prefs', () => {
  it('defaults to sound off, normal theme, red chip, 3D wheel', () => {
    expect(loadPrefs(memStorage())).toEqual({ sound: false, tapis: false, avatar: 'rouge', flat: false })
    expect(defaultPrefs().sound).toBe(false)
  })

  it('round-trips through storage', () => {
    const s = memStorage()
    savePrefs({ sound: true, tapis: true, avatar: 'laiton', flat: true }, s)
    expect(loadPrefs(s)).toEqual({ sound: true, tapis: true, avatar: 'laiton', flat: true })
  })

  it('rejects junk and unknown avatars', () => {
    expect(loadPrefs(memStorage({ 'mnemo.prefs.v1': '{nope' }))).toEqual(defaultPrefs())
    const s = memStorage({ 'mnemo.prefs.v1': JSON.stringify({ sound: 'yes', avatar: 'diamant' }) })
    expect(loadPrefs(s)).toEqual(defaultPrefs())
    expect(AVATARS).toContain(loadPrefs(s).avatar)
  })

  it('survives a storage that throws', () => {
    const throwing = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    } as unknown as Storage
    expect(loadPrefs(throwing)).toEqual(defaultPrefs())
    expect(() => savePrefs(defaultPrefs(), throwing)).not.toThrow()
  })
})

describe('sound', () => {
  it('ticks decelerate and stay inside the spin', () => {
    const t = rattleTimes(3600)
    expect(t[0]).toBe(0)
    expect(t.at(-1)!).toBeLessThan(3600)
    const gaps = t.slice(1).map((x, i) => x - t[i])
    expect(gaps.at(-1)!).toBeGreaterThan(gaps[0])
    expect(rattleTimes(0)).toEqual([])
  })

  it('never creates an AudioContext while muted (the default)', () => {
    const make = vi.fn(() => null)
    const s = new Sound(make)
    s.play('clink')
    s.rattle(3600)
    expect(s.enabled).toBe(false)
    expect(make).not.toHaveBeenCalled()
  })

  it('creates the context lazily once enabled, and copes with no WebAudio', () => {
    const make = vi.fn(() => null)
    const s = new Sound(make)
    s.setEnabled(true)
    expect(make).not.toHaveBeenCalled()
    expect(() => s.play('jackpot')).not.toThrow()
    expect(make).toHaveBeenCalledTimes(1)
  })
})

describe('jackpot', () => {
  const w: Wallet = { chips: 10, carnet: [], jackpot: false }
  it('opens the secret room only on 2046', () => {
    expect(markJackpot(w, 2045)).toBe(w)
    expect(markJackpot(w, 2046).jackpot).toBe(true)
  })
  it('is idempotent', () => {
    const won = markJackpot(w, 2046)
    expect(markJackpot(won, 2046)).toBe(won)
  })
})
