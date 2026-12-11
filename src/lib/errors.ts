export type AppErrorKind = 'stale' | 'duplicate' | 'denied' | 'validation' | 'network' | 'unknown'

export interface AppError {
  kind: AppErrorKind
  message: string
}

interface PgLikeError {
  code?: string
  message?: string
  status?: number
}

export class StaleVersionError extends Error {
  constructor() {
    super('This record changed since you opened it. Reload to compare before saving again.')
    this.name = 'StaleVersionError'
  }
}

/** Maps Supabase/PostgREST errors to user-facing notices (docs/API.md). */
export function toAppError(err: unknown): AppError {
  if (err instanceof StaleVersionError) return { kind: 'stale', message: err.message }
  const e = (err ?? {}) as PgLikeError
  switch (e.code) {
    case '23505':
      return { kind: 'duplicate', message: 'A record with that unit or identifier already exists.' }
    case '42501':
    case 'PGRST301':
      return { kind: 'denied', message: 'You do not have permission for this action. Sign in again or ask an admin.' }
    case '23514':
    case '22P02':
    case '22003':
      return { kind: 'validation', message: 'Some values are out of range. Check the highlighted fields.' }
  }
  if (e.message?.toLowerCase().includes('failed to fetch')) {
    return { kind: 'network', message: 'Cannot reach the server. Your changes were not saved.' }
  }
  return { kind: 'unknown', message: e.message || 'Something went wrong.' }
}
