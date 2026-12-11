import { Suspense, useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useIsFetching } from '@tanstack/react-query'
import * as Dialog from '@radix-ui/react-dialog'
import { Caravan, LayoutDashboard, LogOut, Menu, Truck, Users, UserCog, X } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useFleetRealtime } from '@/features/fleet/api'
import { cn } from '@/lib/utils'
import { realtimeLabel, useRealtimeStatus } from '@/lib/realtime-status'

const nav = [
  { to: '/', label: 'Board', icon: LayoutDashboard, end: true },
  { to: '/drivers', label: 'Drivers', icon: Users },
  { to: '/trucks', label: 'Trucks', icon: Truck },
  { to: '/trailers', label: 'Trailers', icon: Caravan },
  { to: '/staff', label: 'Staff', icon: UserCog },
]

export function AppShell() {
  const { profile, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const fetching = useIsFetching()
  useFleetRealtime()
  const rt = useRealtimeStatus()
  const syncBadge = (
    <p data-testid="sync-state" className="flex items-center gap-2 text-xs text-slate-300">
      <span aria-hidden className={cn('size-2 rounded-full', rt === 'live' ? 'bg-emerald-400' : rt === 'offline' ? 'bg-amber-400' : 'bg-slate-400')} />
      {realtimeLabel[rt]}
    </p>
  )

  const links = (
    <ul className="space-y-1">
      {nav.map(({ to, label, icon: Icon, end }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              cn('flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-slate-200 hover:bg-navy-800 hover:text-white',
                isActive && 'bg-navy-800 text-white')
            }
          >
            <Icon className="size-5" aria-hidden /> {label}
          </NavLink>
        </li>
      ))}
    </ul>
  )

  const account = (
    <div className="space-y-2 border-t border-white/10 pt-3 text-sm text-slate-300">
      {syncBadge}
      <p className="truncate font-medium text-white">{profile?.display_name}</p>
      <p className="capitalize">{profile?.role}</p>
      <button type="button" onClick={() => void signOut()} className="flex min-h-11 items-center gap-2 rounded-md px-2 hover:bg-navy-800 hover:text-white">
        <LogOut className="size-4" aria-hidden /> Sign out
      </button>
    </div>
  )

  return (
    <div className="min-h-screen md:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">Skip to content</a>
      <aside className="hidden w-56 shrink-0 flex-col justify-between bg-navy p-4 md:flex md:sticky md:top-0 md:h-screen" aria-label="Primary">
        <div>
          <p className="mb-6 px-3 text-sm font-semibold uppercase tracking-wider text-white">BCM Hauling</p>
          <nav>{links}</nav>
        </div>
        {account}
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between bg-navy px-4 py-2 md:hidden">
        <p className="text-sm font-semibold uppercase tracking-wider text-white">BCM Hauling</p>
        <span className="ml-auto mr-2">{syncBadge}</span>
        <button type="button" onClick={() => setOpen(true)} className="inline-flex size-11 items-center justify-center text-white" aria-label="Open navigation" aria-expanded={open}>
          <Menu className="size-6" aria-hidden />
        </button>
      </header>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-900/50 md:hidden" />
          <Dialog.Content className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col justify-between bg-navy p-4 md:hidden">
            <div>
              <Dialog.Title className="sr-only">Navigation</Dialog.Title>
              <Dialog.Close className="mb-4 inline-flex size-11 items-center justify-center text-white" aria-label="Close navigation">
                <X className="size-6" aria-hidden />
              </Dialog.Close>
              <nav>{links}</nav>
            </div>
            {account}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <main id="main" className="min-w-0 flex-1 p-4 sm:p-6">
        <div className="mx-auto max-w-7xl">
          <Suspense fallback={<p role="status" className="text-sm text-slate-600">Loading…</p>}>
            <Outlet />
          </Suspense>
        </div>
        <span className="sr-only" role="status">{fetching ? 'Syncing' : ''}</span>
      </main>
    </div>
  )
}
