import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/ui/status-badge'
import { supabase } from '@/lib/supabase'
import { StaleVersionError, toAppError } from '@/lib/errors'
import type { TablesUpdate } from '@/lib/database.types'
import { useAuth, type Profile } from './auth-context'

export function StaffPage() {
  const { profile: me } = useAuth()
  const isAdmin = me?.role === 'admin'
  const qc = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const staff = useQuery({
    queryKey: ['staff'],
    queryFn: async () => {
      const { data, error: err } = await supabase.from('profiles').select('*').order('display_name')
      if (err) throw err
      return data
    },
  })
  const update = useMutation({
    mutationFn: async ({ row, values }: { row: Profile; values: TablesUpdate<'profiles'> }) => {
      const { data, error: err } = await supabase.from('profiles').update(values).eq('id', row.id).eq('version', row.version).select('id').maybeSingle()
      if (err) throw err
      if (!data) throw new StaleVersionError()
    },
    onError: (err) => setError(toAppError(err).message),
    onSuccess: () => setError(null),
    onSettled: () => qc.invalidateQueries({ queryKey: ['staff'] }),
  })

  return (
    <section aria-labelledby="staff-title" className="space-y-4">
      <div>
        <h1 id="staff-title" className="text-2xl font-semibold">Staff</h1>
        <p className="text-sm text-slate-600">Invite-only. New staff are added by an admin through the local Supabase dashboard; invitations are not sent from this pilot.</p>
      </div>
      {error ? <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p> : null}
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        {(staff.data ?? []).map((p) => {
          const self = p.id === me?.id
          return (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-medium">{p.display_name}{self ? ' (you)' : ''}</p>
                <p className="text-sm capitalize text-slate-600">{p.role}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={p.active ? 'green' : 'slate'}>{p.active ? 'Active' : 'Disabled'}</StatusBadge>
                {isAdmin && !self ? (
                  <>
                    <Button size="sm" variant="secondary" onClick={() => update.mutate({ row: p, values: { role: p.role === 'admin' ? 'dispatcher' : 'admin' } })}>
                      Make {p.role === 'admin' ? 'dispatcher' : 'admin'}
                    </Button>
                    <Button size="sm" variant={p.active ? 'danger' : 'secondary'} onClick={() => update.mutate({ row: p, values: { active: !p.active } })}>
                      {p.active ? 'Disable' : 'Enable'}
                    </Button>
                  </>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
