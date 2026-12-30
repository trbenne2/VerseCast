/** Largest whole size from `min` to `max` that fits, or `min` if none do. */
export function fitFontSize(max: number, min: number, fits: (px: number) => boolean): number {
  let low = min
  let high = max
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (fits(middle)) low = middle
    else high = middle - 1
  }
  return low
}
