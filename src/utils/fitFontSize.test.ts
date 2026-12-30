import { expect, test } from 'vitest'
import { fitFontSize } from './fitFontSize'

test.each([
  ['uses the maximum when it fits', 200, 96],
  ['finds the largest size that fits', 57, 57],
  ['finds a size one below the maximum', 95, 95],
  ['stops at the minimum when nothing fits', 0, 24],
])('%s', (_, limit, expected) => {
  expect(fitFontSize(96, 24, (px) => px <= limit)).toBe(expected)
})
