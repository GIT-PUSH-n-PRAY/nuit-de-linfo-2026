import { describe, expect, it, vi } from 'vitest'
import { SpinController, type WheelView } from '../../src/features/mnemo/core/spinController'
import { pocketAtPointer } from '../../src/features/mnemo/core/spin'
import { YEARS } from '../../src/features/mnemo/core/years'

function fakeView() {
  let release: (() => void) | null = null
  const view: WheelView & { finish(): void; last: number } = {
    last: 0,
    spinTo: vi.fn((_from: number, to: number) => {
      view.last = to
      return new Promise<void>((r) => (release = r))
    }),
    skip: vi.fn(() => release?.()),
    setRotation: vi.fn(),
    finish: () => release?.(),
  }
  return view
}

const opts = (idx: number) => ({ pointer: () => Math.PI, reduced: () => false, rand: () => idx })

describe('SpinController', () => {
  it('spins once even when spin() is mashed', async () => {
    const view = fakeView()
    const c = new SpinController(view, opts(7))
    const p = c.spin()
    expect(c.spin()).toBeNull()
    expect(view.spinTo).toHaveBeenCalledTimes(1)
    expect(c.state).toBe('spinning')
    view.finish()
    expect(await p).toBe(YEARS[7])
    expect(c.state).toBe('landed')
  })

  it('skip lands on the same, pre-computed year', async () => {
    const view = fakeView()
    const c = new SpinController(view, opts(33))
    const p = c.spin()
    c.skip()
    expect(await p).toBe(YEARS[33])
    expect(pocketAtPointer(view.last, Math.PI)).toBe(33)
  })

  it('notifies listeners of each state', async () => {
    const view = fakeView()
    const seen: string[] = []
    const c = new SpinController(view, opts(0))
    c.subscribe(() => seen.push(c.state))
    const p = c.spin()
    view.finish()
    await p
    expect(seen).toEqual(['spinning', 'landed'])
  })
})
