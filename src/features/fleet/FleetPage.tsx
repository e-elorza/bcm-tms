import { useMemo, useState, type ReactNode } from 'react'
import { useForm, type FieldValues } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { z } from 'zod'
import { Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CheckboxField, InputField, SelectField, TextareaField } from '@/components/ui/field'
import { Sheet } from '@/components/ui/sheet'
import { StatusBadge } from '@/components/ui/status-badge'
import { toAppError, type AppError } from '@/lib/errors'
import type { TablesInsert, TablesUpdate } from '@/lib/database.types'
import { useAuth } from '@/features/auth/auth-context'
import { useCreateFleet, useFleetList, useUpdateFleet, type FleetRow, type FleetTable } from './api'

export interface FieldDef {
  name: string
  label: string
  kind: 'text' | 'number' | 'select' | 'checkbox' | 'textarea'
  options?: readonly { value: string; label: string }[]
  hint?: string
  wide?: boolean
}

export interface ColumnDef<R> {
  header: string
  cell: (row: R) => ReactNode
  className?: string
}

interface FleetPageProps<T extends FleetTable> {
  table: T
  title: string
  singular: string
  adminOnlyWrites: boolean
  schema: z.ZodType<FieldValues, FieldValues>
  fields: FieldDef[]
  columns: ColumnDef<FleetRow<T>>[]
  primary: (row: FleetRow<T>) => string
  searchText: (row: FleetRow<T>) => string
}

type Editing<R> = { mode: 'create' } | { mode: 'edit'; row: R }

function toFormValues(fields: FieldDef[], row?: Record<string, unknown>): FieldValues {
  const out: FieldValues = {}
  for (const f of fields) {
    const v = row?.[f.name]
    if (f.kind === 'checkbox') out[f.name] = Boolean(v)
    else if (f.kind === 'select') out[f.name] = v ?? f.options?.[0]?.value ?? ''
    else out[f.name] = v === null || v === undefined ? '' : String(v)
  }
  return out
}

export function FleetPage<T extends FleetTable>(props: FleetPageProps<T>) {
  const { table, title, singular, adminOnlyWrites, columns, primary, searchText } = props
  const { profile } = useAuth()
  const canWrite = !adminOnlyWrites || profile?.role === 'admin'
  const list = useFleetList(table)
  const update = useUpdateFleet(table)
  const [query, setQuery] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [editing, setEditing] = useState<Editing<FleetRow<T>> | null>(null)
  const [rowError, setRowError] = useState<AppError | null>(null)

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (list.data ?? []).filter((r) => (showInactive || r.active) && (!q || searchText(r).toLowerCase().includes(q)))
  }, [list.data, query, showInactive, searchText])

  const activeCount = (list.data ?? []).filter((r) => r.active).length

  async function toggleActive(row: FleetRow<T>) {
    setRowError(null)
    try {
      await update.mutateAsync({ id: row.id, version: row.version, values: { active: !row.active } as TablesUpdate<T> })
    } catch (err) {
      setRowError(toAppError(err))
    }
  }

  return (
    <section aria-labelledby="page-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 id="page-title" className="text-2xl font-semibold">{title}</h1>
          <p className="text-sm text-slate-600">
            {activeCount} active{adminOnlyWrites && !canWrite ? ' · view only, admins manage equipment' : ''}
          </p>
        </div>
        {canWrite ? (
          <Button onClick={() => setEditing({ mode: 'create' })}>
            <Plus className="size-4" aria-hidden /> Add {singular}
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            type="search"
            aria-label={`Search ${title.toLowerCase()}`}
            placeholder="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="block min-h-11 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-sm"
          />
        </div>
        <CheckboxField label="Show inactive" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
      </div>

      {rowError ? <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{rowError.message}</p> : null}

      {list.isPending ? (
        <p role="status" className="text-sm text-slate-600">Loading {title.toLowerCase()}…</p>
      ) : list.isError ? (
        <p role="alert" className="text-sm text-red-700">{toAppError(list.error).message}</p>
      ) : rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
          {query ? `No ${title.toLowerCase()} match “${query}”.` : `No ${title.toLowerCase()} yet.`}
        </div>
      ) : (
        <>
          {/* Phones and tablets: stacked summaries */}
          <ul className="space-y-2 lg:hidden" aria-label={title}>
            {rows.map((row) => (
              <li key={row.id} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{primary(row)}</p>
                  <StatusBadge tone={row.active ? 'green' : 'slate'}>{row.active ? 'Active' : 'Inactive'}</StatusBadge>
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  {columns.slice(1).map((c) => (
                    <div key={c.header} className="min-w-0">
                      <dt className="text-xs text-slate-500">{c.header}</dt>
                      <dd className="truncate">{c.cell(row)}</dd>
                    </div>
                  ))}
                </dl>
                {canWrite ? (
                  <div className="mt-3 flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setEditing({ mode: 'edit', row })}>Edit</Button>
                    <Button variant={row.active ? 'danger' : 'secondary'} size="sm" onClick={() => void toggleActive(row)}>
                      {row.active ? 'Deactivate' : 'Reactivate'}
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <div className="hidden overflow-hidden rounded-lg border border-slate-200 bg-white lg:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  {columns.map((c) => <th key={c.header} scope="col" className={`px-4 py-2 font-medium ${c.className ?? ''}`}>{c.header}</th>)}
                  <th scope="col" className="px-4 py-2 font-medium">Status</th>
                  {canWrite ? <th scope="col" className="px-4 py-2"><span className="sr-only">Actions</span></th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.id} className={row.active ? '' : 'text-slate-500'}>
                    {columns.map((c) => <td key={c.header} className={`px-4 py-2 ${c.className ?? ''}`}>{c.cell(row)}</td>)}
                    <td className="px-4 py-2"><StatusBadge tone={row.active ? 'green' : 'slate'}>{row.active ? 'Active' : 'Inactive'}</StatusBadge></td>
                    {canWrite ? (
                      <td className="whitespace-nowrap px-4 py-1 text-right">
                        <Button variant="ghost" size="sm" onClick={() => setEditing({ mode: 'edit', row })} aria-label={`Edit ${primary(row)}`}>Edit</Button>
                        <Button variant="ghost" size="sm" onClick={() => void toggleActive(row)} aria-label={`${row.active ? 'Deactivate' : 'Reactivate'} ${primary(row)}`}>
                          {row.active ? 'Deactivate' : 'Reactivate'}
                        </Button>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {editing ? (
        <FleetFormSheet
          key={editing.mode === 'edit' ? editing.row.id : 'new'}
          {...props}
          editing={editing}
          latest={editing.mode === 'edit' ? list.data?.find((r) => r.id === editing.row.id) : undefined}
          onDone={() => setEditing(null)}
        />
      ) : null}
    </section>
  )
}

interface FormSheetProps<T extends FleetTable> extends FleetPageProps<T> {
  editing: Editing<FleetRow<T>>
  latest?: FleetRow<T>
  onDone: () => void
}

function FleetFormSheet<T extends FleetTable>({ table, singular, schema, fields, editing, latest, onDone }: FormSheetProps<T>) {
  const create = useCreateFleet(table)
  const update = useUpdateFleet(table)
  const initial = editing.mode === 'edit' ? editing.row : undefined
  const [baseVersion, setBaseVersion] = useState(initial?.version ?? 0)
  const [error, setError] = useState<AppError | null>(null)
  const form = useForm<FieldValues>({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(fields, initial as Record<string, unknown> | undefined),
  })
  const { register, handleSubmit, formState, reset } = form

  const onSubmit = handleSubmit(async (values) => {
    setError(null)
    try {
      if (editing.mode === 'create') {
        await create.mutateAsync(values as TablesInsert<T>)
      } else {
        await update.mutateAsync({ id: editing.row.id, version: baseVersion, values: values as TablesUpdate<T> })
      }
      onDone()
    } catch (err) {
      setError(toAppError(err))
    }
  })

  const formId = `${table}-form`
  return (
    <Sheet
      open
      onOpenChange={(o) => !o && onDone()}
      title={editing.mode === 'create' ? `Add ${singular}` : `Edit ${singular}`}
      description={editing.mode === 'edit' ? `Version ${baseVersion}` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onDone}>Cancel</Button>
          <Button type="submit" form={formId} disabled={formState.isSubmitting}>
            {formState.isSubmitting ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {error ? (
          <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 sm:col-span-2">
            <p>{error.message}</p>
            {error.kind === 'stale' && latest ? (
              <div className="mt-2 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => { reset(toFormValues(fields, latest as Record<string, unknown>)); setBaseVersion(latest.version); setError(null) }}>
                  Discard my edits, load latest
                </Button>
                <Button size="sm" variant="secondary" onClick={() => { setBaseVersion(latest.version); setError(null) }}>
                  Keep my edits over version {latest.version}
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
        {fields.map((f) => {
          const err = formState.errors[f.name]?.message as string | undefined
          const cls = f.wide || f.kind === 'textarea' ? 'sm:col-span-2' : undefined
          switch (f.kind) {
            case 'checkbox':
              return <CheckboxField key={f.name} label={f.label} className={cls} {...register(f.name)} />
            case 'select':
              return <SelectField key={f.name} label={f.label} error={err} className={cls} options={[...(f.options ?? [])]} {...register(f.name)} />
            case 'textarea':
              return <TextareaField key={f.name} label={f.label} error={err} className={cls} {...register(f.name)} />
            default:
              return (
                <InputField
                  key={f.name}
                  label={f.label}
                  hint={f.hint}
                  error={err}
                  className={cls}
                  inputMode={f.kind === 'number' ? 'decimal' : undefined}
                  {...register(f.name)}
                />
              )
          }
        })}
      </form>
    </Sheet>
  )
}
