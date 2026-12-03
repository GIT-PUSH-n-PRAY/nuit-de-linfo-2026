/** Wheel colours, read from the live CSS tokens so the Konami "tapis vert" theme reaches the 3D scene too. */
export type WheelTheme = {
  ink: string
  ink2: string
  ink3: string
  felt: string
  felt2: string
  feltDeep: string
  brass: string
  brass2: string
  brassDim: string
  ivory: string
  pocketA: string
  pocketB: string
}

const VARS: Record<keyof WheelTheme, string> = {
  ink: '--ink',
  ink2: '--ink-2',
  ink3: '--ink-3',
  felt: '--felt',
  felt2: '--felt-2',
  feltDeep: '--felt-deep',
  brass: '--brass',
  brass2: '--brass-2',
  brassDim: '--brass-dim',
  ivory: '--ivory',
  pocketA: '--pocket-a',
  pocketB: '--pocket-b',
}

const FALLBACK: WheelTheme = {
  ink: '#0b1020',
  ink2: '#121a30',
  ink3: '#1b2440',
  felt: '#0f3b2e',
  felt2: '#145040',
  feltDeep: '#0a2a21',
  brass: '#c9a55a',
  brass2: '#e3c887',
  brassDim: '#8a7240',
  ivory: '#f3ebdd',
  pocketA: '#161b2b',
  pocketB: '#5a1e22',
}

export function readTheme(el: Element): WheelTheme {
  const cs = getComputedStyle(el)
  const out = { ...FALLBACK }
  for (const k of Object.keys(VARS) as (keyof WheelTheme)[]) {
    const v = cs.getPropertyValue(VARS[k]).trim()
    if (v) out[k] = v
  }
  return out
}
