import { describe, expect, it } from 'vitest'
import { clamp } from '../src/clamp.js'

describe('clamp', () => {
  it('返回区间内的原值', () => {
    expect(clamp(5, 0, 10)).toBe(5)
  })

  it('小于下限时钳制到下限', () => {
    expect(clamp(-1, 0, 10)).toBe(0)
  })

  it('大于上限时钳制到上限', () => {
    expect(clamp(11, 0, 10)).toBe(10)
  })

  it('min > max 时抛出 RangeError', () => {
    expect(() => clamp(1, 10, 0)).toThrow(RangeError)
  })
})
