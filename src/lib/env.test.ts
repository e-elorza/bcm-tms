import { describe, expect, it } from 'vitest'
import { readEnv } from './env'

describe('readEnv', () => {
  it('accepts publishable config', () => {
    expect(readEnv({ VITE_SUPABASE_URL: 'http://127.0.0.1:54321', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abcdefghijklmnop' }).VITE_SUPABASE_URL)
      .toBe('http://127.0.0.1:54321')
  })
  it('rejects missing config', () => {
    expect(() => readEnv({})).toThrow(/Missing Supabase configuration/)
  })
})
