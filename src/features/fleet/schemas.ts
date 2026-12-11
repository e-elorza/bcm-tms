import { z } from 'zod'

const blankToNull = (v: unknown) => {
  if (v === undefined || v === null) return null
  if (typeof v === 'string') return v.trim() === '' ? null : v.trim()
  return v
}

const optText = (max: number) => z.preprocess(blankToNull, z.string().max(max, `At most ${max} characters`).nullable())
const reqText = (max: number, label: string) => z.string().trim().min(1, `${label} is required`).max(max, `At most ${max} characters`)
const optPositive = (label: string) =>
  z.preprocess(
    (v) => (blankToNull(v) === null ? null : Number(v)),
    z.number({ error: `${label} must be a number` }).positive(`${label} must be greater than 0`).nullable(),
  )
const optInt = (label: string, min: number, max: number) =>
  z.preprocess(
    (v) => (blankToNull(v) === null ? null : Number(v)),
    z.number({ error: `${label} must be a number` }).int(`${label} must be a whole number`).min(min).max(max).nullable(),
  )
const optVin = z.preprocess(
  (v) => {
    const t = blankToNull(v)
    return typeof t === 'string' ? t.toUpperCase() : t
  },
  z.string().regex(/^[A-HJ-NPR-Z0-9]{17}$/, 'VIN must be 17 characters without I, O or Q').nullable(),
)

export const availabilityOptions = [
  { value: 'available', label: 'Available' },
  { value: 'on_trip', label: 'On trip' },
  { value: 'off_duty', label: 'Off duty' },
  { value: 'unavailable', label: 'Unavailable' },
] as const

export const driverSchema = z.object({
  name: reqText(120, 'Name'),
  phone: optText(40),
  email: z.preprocess(blankToNull, z.email('Enter a valid email').nullable()),
  home_base: optText(120),
  availability: z.enum(['available', 'on_trip', 'off_duty', 'unavailable']),
  notes: optText(4000),
})

export const truckSchema = z.object({
  unit: reqText(40, 'Unit'),
  year: optInt('Year', 1980, 2100),
  make: optText(60),
  model: optText(60),
  vin: optVin,
  plate: optText(20),
  mpg: optPositive('MPG'),
  tow_limit_lb: optPositive('Tow limit'),
  gvwr_lb: optPositive('GVWR'),
  gcwr_lb: optPositive('GCWR'),
})

export const trailerSchema = z.object({
  unit: reqText(40, 'Unit'),
  type: optText(60),
  enclosed: z.boolean(),
  winch: z.boolean(),
  slots: optInt('Slots', 1, 20),
  usable_ft: optPositive('Usable length'),
  width_in: optPositive('Width'),
  empty_lb: optPositive('Empty weight'),
  gvwr_lb: optPositive('GVWR'),
  payload_lb: optPositive('Payload'),
})

export type DriverInput = z.output<typeof driverSchema>
export type TruckInput = z.output<typeof truckSchema>
export type TrailerInput = z.output<typeof trailerSchema>
