/** ↑ ↑ ↓ ↓ ← → ← → B A: the casino's oldest secret. */
export const KONAMI = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
] as const

/**
 * Returns a key handler that calls onMatch each time the full sequence is typed.
 * A wrong key restarts the sequence (and may itself be its first key).
 */
export function konamiDetector(onMatch: () => void): (key: string) => void {
  let at = 0
  return (raw: string) => {
    const key = raw.length === 1 ? raw.toLowerCase() : raw
    if (key === KONAMI[at]) at++
    else at = key === KONAMI[0] ? 1 : 0
    if (at === KONAMI.length) {
      at = 0
      onMatch()
    }
  }
}
