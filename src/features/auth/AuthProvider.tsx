import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { AuthContext, type AuthState, type Profile } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [status, setStatus] = useState<AuthState['status']>('loading')

  useEffect(() => {
    let cancelled = false
    async function load(next: Session | null) {
      setSession(next)
      if (!next) {
        setProfile(null)
        setStatus('signed_out')
        return
      }
      // RLS returns no row unless the membership is active.
      const { data } = await supabase.from('profiles').select('*').eq('id', next.user.id).maybeSingle()
      if (cancelled) return
      setProfile(data ?? null)
      setStatus(data?.active ? 'ready' : 'no_access')
    }
    supabase.auth.getSession().then(({ data }) => load(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      // Defer to avoid calling Supabase inside the auth callback.
      setTimeout(() => void load(next), 0)
    })
    return () => {
      cancelled = true
      sub.subscription.unsubscribe()
    }
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    queryClient.clear()
  }, [queryClient])

  const value = useMemo<AuthState>(() => ({ status, session, profile, signOut }), [status, session, profile, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
