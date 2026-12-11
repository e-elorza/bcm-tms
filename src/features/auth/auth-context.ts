import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Tables } from '@/lib/database.types'

export type Profile = Tables<'profiles'>

export interface AuthState {
  status: 'loading' | 'signed_out' | 'no_access' | 'ready'
  session: Session | null
  profile: Profile | null
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
