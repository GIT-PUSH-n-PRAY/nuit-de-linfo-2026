/**
 * The memory meter: purely cosmetic, never punitive. After 90 s idle, the
 * player's memories of 2046 fade slowly to a floor; any action restores them.
 * No chips are ever lost to idleness.
 */
export const IDLE_GRACE_MS = 90_000
export const FADE_MS = 4 * 60_000
export const MEMORY_FLOOR = 0.3

/** Level in [MEMORY_FLOOR, 1] for a given idle time. */
export function memoryLevel(idleMs: number): number {
  if (!(idleMs > IDLE_GRACE_MS)) return 1
  const t = Math.min(1, (idleMs - IDLE_GRACE_MS) / FADE_MS)
  return 1 - t * (1 - MEMORY_FLOOR)
}

/** The words a screen reader hears for the meter. */
export function memoryWords(level: number): string {
  if (level >= 1) return 'Souvenirs nets'
  if (level > 0.65) return 'Souvenirs qui pâlissent'
  if (level > MEMORY_FLOOR) return 'Souvenirs flous'
  return 'Souvenirs presque effacés'
}
