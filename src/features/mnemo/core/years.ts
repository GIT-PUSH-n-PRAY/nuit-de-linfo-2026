export const FIRST_YEAR = 2006
export const JACKPOT_YEAR = 2046
export const POCKETS = JACKPOT_YEAR - FIRST_YEAR + 1 // 41

/** Pocket order on the wheel: chronological, clockwise from the top pointer. */
export const YEARS: readonly number[] = Object.freeze(
  Array.from({ length: POCKETS }, (_, i) => FIRST_YEAR + i),
)

/** Present-day pivot: years after this are museum canon (speculative). */
export const PRESENT_YEAR = 2026
