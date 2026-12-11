import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { ADMIN, LOCAL_PASSWORD } from './helpers.ts'

/**
 * After `supabase db reset`, Realtime acknowledges subscriptions before it can
 * deliver changes. Wait until a change round-trips so live-update flows are fair.
 */
export default async function globalSetup() {
  const text = readFileSync('.env.local', 'utf8')
  const get = (k: string) => text.match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1]?.trim() ?? ''
  const client = createClient(get('VITE_SUPABASE_URL'), get('VITE_SUPABASE_PUBLISHABLE_KEY'), { auth: { persistSession: false } })
  const { error } = await client.auth.signInWithPassword({ email: ADMIN.email, password: LOCAL_PASSWORD })
  if (error) throw error

  const deadline = Date.now() + 120_000
  try {
    while (Date.now() < deadline) {
      const received = await new Promise<boolean>((resolve) => {
        const channel = client.channel(`warmup-${Date.now()}`)
        const timer = setTimeout(() => resolve(false), 5_000)
        channel
          .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'drivers' }, () => {
            clearTimeout(timer)
            resolve(true)
          })
          .subscribe(async (status) => {
            if (status !== 'SUBSCRIBED') return
            // No-op update of a seeded synthetic driver: fires a change, logs no audit diff.
            const { data } = await client.from('drivers').select('id, availability').limit(1).single()
            if (data) await client.from('drivers').update({ availability: data.availability }).eq('id', data.id)
          })
      })
      await client.removeAllChannels()
      if (received) return
    }
    throw new Error('Supabase Realtime did not deliver changes within 120s')
  } finally {
    await client.auth.signOut()
  }
}
