import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { StaleVersionError } from '@/lib/errors'
import { setRealtimeStatus } from '@/lib/realtime-status'
import type { Tables, TablesInsert, TablesUpdate } from '@/lib/database.types'

export type FleetTable = 'drivers' | 'trucks' | 'trailers'
export type FleetRow<T extends FleetTable> = Tables<T>

export const fleetKeys = { list: (table: FleetTable) => ['fleet', table] as const }

const orderColumn: Record<FleetTable, 'name' | 'unit'> = { drivers: 'name', trucks: 'unit', trailers: 'unit' }

export function useFleetList<T extends FleetTable>(table: T) {
  return useQuery({
    queryKey: fleetKeys.list(table),
    queryFn: async () => {
      const { data, error } = await supabase.from(table).select('*').order('active', { ascending: false }).order(orderColumn[table])
      if (error) throw error
      return data as unknown as FleetRow<T>[]
    },
  })
}

export function useCreateFleet<T extends FleetTable>(table: T) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (values: TablesInsert<T>) => {
      const { data, error } = await supabase.from(table).insert(values as never).select('id, version').single()
      if (error) throw error
      return data
    },
    onSettled: () => qc.invalidateQueries({ queryKey: fleetKeys.list(table) }),
  })
}

/** Optimistic concurrency: the update only applies if the version is unchanged. */
export function useUpdateFleet<T extends FleetTable>(table: T) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, version, values }: { id: string; version: number; values: TablesUpdate<T> }) => {
      // All fleet tables share id/version; narrow the generic for the query builder.
      const { data, error } = await supabase
        .from(table as 'drivers')
        .update(values as never)
        .eq('id', id)
        .eq('version', version)
        .select('id, version')
        .maybeSingle()
      if (error) throw error
      if (!data) throw new StaleVersionError()
      return data
    },
    onSettled: () => qc.invalidateQueries({ queryKey: fleetKeys.list(table) }),
  })
}

/** Invalidate fleet lists when another staff member changes them. */
export function useFleetRealtime() {
  const qc = useQueryClient()
  useEffect(() => {
    const channel = supabase.channel('fleet-changes')
    for (const table of ['drivers', 'trucks', 'trailers'] as const) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        void qc.invalidateQueries({ queryKey: fleetKeys.list(table) })
      })
    }
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        setRealtimeStatus('live')
        // Refetch on (re)connect so nothing missed while disconnected is lost.
        void qc.invalidateQueries({ queryKey: ['fleet'] })
      } else {
        setRealtimeStatus('offline')
      }
    })
    return () => {
      setRealtimeStatus('connecting')
      void supabase.removeChannel(channel)
    }
  }, [qc])
}
