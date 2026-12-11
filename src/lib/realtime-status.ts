import { useSyncExternalStore } from 'react'

export type RealtimeStatus = 'connecting' | 'live' | 'offline'

let status: RealtimeStatus = 'connecting'
const listeners = new Set<() => void>()

export function setRealtimeStatus(next: RealtimeStatus) {
  if (next === status) return
  status = next
  for (const l of listeners) l()
}

export function useRealtimeStatus(): RealtimeStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => status,
  )
}

export const realtimeLabel: Record<RealtimeStatus, string> = {
  connecting: 'Connecting…',
  live: 'Live',
  offline: 'Offline · refreshing every 30s',
}
