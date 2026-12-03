/** arr[i] when i is known to be in range (the museum compiles with noUncheckedIndexedAccess). */
export function at<T>(arr: ArrayLike<T>, i: number): T {
  const v = arr[i]
  if (v === undefined) throw new RangeError(`index ${i} out of range (${arr.length})`)
  return v
}
