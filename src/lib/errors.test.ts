import { describe, expect, it } from 'vitest'
import { StaleVersionError, toAppError } from './errors'

describe('toAppError', () => {
  it('maps unique violations to duplicate', () => {
    expect(toAppError({ code: '23505', message: 'dup' }).kind).toBe('duplicate')
  })
  it('maps RLS denials to denied', () => {
    expect(toAppError({ code: '42501' }).kind).toBe('denied')
  })
  it('maps stale versions', () => {
    expect(toAppError(new StaleVersionError()).kind).toBe('stale')
  })
  it('maps network failures', () => {
    expect(toAppError(new TypeError('Failed to fetch')).kind).toBe('network')
  })
})
