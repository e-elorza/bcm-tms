import { describe, expect, it } from 'vitest'
import { formatMeasure } from './format'

describe('formatMeasure', () => {
  it('formats US units with separators', () => expect(formatMeasure(17500, 'lb')).toBe('17,500 lb'))
  it('keeps decimals', () => expect(formatMeasure(40.5, 'ft')).toBe('40.5 ft'))
  it('shows unknown for missing data', () => expect(formatMeasure(null, 'lb')).toBe('Unknown'))
})
