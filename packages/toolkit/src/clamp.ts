/**
 * 将数值限制在 [min, max] 区间内。
 * @example clamp(5, 0, 10) // 5
 * @example clamp(-1, 0, 10) // 0
 */
export function clamp(value: number, min: number, max: number): number {
  if (min > max) {
    throw new RangeError(`min (${min}) must not exceed max (${max})`)
  }
  return Math.min(max, Math.max(min, value))
}
