import { useState } from 'react'
import { Link } from 'react-router'
import { useIsFetching } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/ui/status-badge'
import { useFleetList } from '@/features/fleet/api'
import { availabilityOptions } from '@/features/fleet/schemas'

const tone = { available: 'green', on_trip: 'blue', off_duty: 'slate', unavailable: 'amber' } as const

export function BoardPage() {
  const drivers = useFleetList('drivers')
  const fetching = useIsFetching()
  const syncedAt = drivers.dataUpdatedAt ? new Date(drivers.dataUpdatedAt) : null
  const [today] = useState(() =>
    new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(Date.now()),
  )
  const active = (drivers.data ?? []).filter((d) => d.active)

  return (
    <section aria-labelledby="board-title" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id="board-title" className="text-2xl font-semibold">Board</h1>
          <p className="text-sm text-slate-600">
            {today} ·{' '}
            {fetching ? 'Syncing…' : syncedAt ? `Synced ${syncedAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}` : 'Not synced'}
          </p>
        </div>
        <Button disabled title="Quick Add arrives in Phase 2">Add Load</Button>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
        Loads, trips, exceptions and the unassigned queue arrive in later phases. Fleet records below are live.
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Drivers</h2>
          <Link to="/drivers" className="text-sm font-medium text-action hover:underline">Manage drivers</Link>
        </div>
        {drivers.isPending ? (
          <p role="status" className="text-sm text-slate-600">Loading drivers…</p>
        ) : active.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">No active drivers.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2" aria-label="Active drivers">
            {active.map((d) => (
              <li key={d.id} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{d.name}</p>
                    <p className="text-sm text-slate-600">{d.home_base ?? 'Home base unknown'}</p>
                  </div>
                  <StatusBadge tone={tone[d.availability]}>
                    {availabilityOptions.find((o) => o.value === d.availability)?.label ?? d.availability}
                  </StatusBadge>
                </div>
                <p className="mt-3 text-xs text-slate-500">No trip assigned · location not recorded</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
