import type { FieldValues } from 'react-hook-form'
import type { z } from 'zod'
import { FleetPage, type FieldDef } from './FleetPage'
import { availabilityOptions, driverSchema, trailerSchema, truckSchema } from './schemas'
import { formatMeasure } from './format'

const asFormSchema = (s: z.ZodType) => s as unknown as z.ZodType<FieldValues, FieldValues>
const availabilityLabel = (v: string) => availabilityOptions.find((o) => o.value === v)?.label ?? v
const dash = (v: string | number | null) => (v === null || v === '' ? '—' : String(v))

const driverFields: FieldDef[] = [
  { name: 'name', label: 'Name', kind: 'text', wide: true },
  { name: 'phone', label: 'Phone', kind: 'text' },
  { name: 'email', label: 'Email', kind: 'text' },
  { name: 'home_base', label: 'Home base', kind: 'text', hint: 'City, ST' },
  { name: 'availability', label: 'Availability', kind: 'select', options: availabilityOptions },
  { name: 'notes', label: 'Notes', kind: 'textarea' },
]

export function DriversPage() {
  return (
    <FleetPage
      table="drivers"
      title="Drivers"
      singular="driver"
      adminOnlyWrites={false}
      schema={asFormSchema(driverSchema)}
      fields={driverFields}
      primary={(r) => r.name}
      searchText={(r) => [r.name, r.phone, r.email, r.home_base].join(' ')}
      columns={[
        { header: 'Name', cell: (r) => <span className="font-medium">{r.name}</span> },
        { header: 'Home base', cell: (r) => dash(r.home_base) },
        { header: 'Availability', cell: (r) => availabilityLabel(r.availability) },
        { header: 'Phone', cell: (r) => dash(r.phone) },
      ]}
    />
  )
}

const truckFields: FieldDef[] = [
  { name: 'unit', label: 'Unit', kind: 'text' },
  { name: 'year', label: 'Year', kind: 'number' },
  { name: 'make', label: 'Make', kind: 'text' },
  { name: 'model', label: 'Model', kind: 'text' },
  { name: 'vin', label: 'VIN', kind: 'text', wide: true },
  { name: 'plate', label: 'Plate', kind: 'text' },
  { name: 'mpg', label: 'MPG', kind: 'number' },
  { name: 'tow_limit_lb', label: 'Tow limit (lb)', kind: 'number' },
  { name: 'gvwr_lb', label: 'GVWR (lb)', kind: 'number' },
  { name: 'gcwr_lb', label: 'GCWR (lb)', kind: 'number' },
]

export function TrucksPage() {
  return (
    <FleetPage
      table="trucks"
      title="Trucks"
      singular="truck"
      adminOnlyWrites
      schema={asFormSchema(truckSchema)}
      fields={truckFields}
      primary={(r) => r.unit}
      searchText={(r) => [r.unit, r.make, r.model, r.vin, r.plate].join(' ')}
      columns={[
        { header: 'Unit', cell: (r) => <span className="font-medium">{r.unit}</span> },
        { header: 'Vehicle', cell: (r) => [r.year, r.make, r.model].filter(Boolean).join(' ') || '—' },
        { header: 'Plate', cell: (r) => dash(r.plate) },
        { header: 'Tow limit', cell: (r) => formatMeasure(r.tow_limit_lb, 'lb'), className: 'text-right' },
        { header: 'GCWR', cell: (r) => formatMeasure(r.gcwr_lb, 'lb'), className: 'text-right' },
      ]}
    />
  )
}

const trailerFields: FieldDef[] = [
  { name: 'unit', label: 'Unit', kind: 'text' },
  { name: 'type', label: 'Type', kind: 'text' },
  { name: 'slots', label: 'Slots', kind: 'number' },
  { name: 'usable_ft', label: 'Usable length (ft)', kind: 'number' },
  { name: 'width_in', label: 'Width (in)', kind: 'number' },
  { name: 'empty_lb', label: 'Empty weight (lb)', kind: 'number' },
  { name: 'gvwr_lb', label: 'GVWR (lb)', kind: 'number' },
  { name: 'payload_lb', label: 'Payload (lb)', kind: 'number' },
  { name: 'enclosed', label: 'Enclosed', kind: 'checkbox' },
  { name: 'winch', label: 'Winch', kind: 'checkbox' },
]

export function TrailersPage() {
  return (
    <FleetPage
      table="trailers"
      title="Trailers"
      singular="trailer"
      adminOnlyWrites
      schema={asFormSchema(trailerSchema)}
      fields={trailerFields}
      primary={(r) => r.unit}
      searchText={(r) => [r.unit, r.type].join(' ')}
      columns={[
        { header: 'Unit', cell: (r) => <span className="font-medium">{r.unit}</span> },
        { header: 'Type', cell: (r) => `${dash(r.type)}${r.enclosed ? ' · enclosed' : ''}` },
        { header: 'Slots', cell: (r) => dash(r.slots), className: 'text-right' },
        { header: 'Usable', cell: (r) => formatMeasure(r.usable_ft, 'ft'), className: 'text-right' },
        { header: 'Payload', cell: (r) => formatMeasure(r.payload_lb, 'lb'), className: 'text-right' },
      ]}
    />
  )
}
