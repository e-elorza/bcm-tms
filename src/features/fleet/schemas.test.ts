import { describe, expect, it } from 'vitest'
import { driverSchema, trailerSchema, truckSchema } from './schemas'

describe('fleet schemas', () => {
  it('turns blank optional driver fields into null', () => {
    const r = driverSchema.parse({ name: ' Fifth Driver ', phone: '', email: '', home_base: 'Denver, CO', availability: 'available', notes: '' })
    expect(r).toEqual({ name: 'Fifth Driver', phone: null, email: null, home_base: 'Denver, CO', availability: 'available', notes: null })
  })
  it('requires a driver name', () => {
    expect(driverSchema.safeParse({ name: '  ', availability: 'available' }).success).toBe(false)
  })
  it('uppercases and validates truck VINs', () => {
    expect(truckSchema.parse({ unit: 'T-1', vin: '3c7wrnfl0ng000101' }).vin).toBe('3C7WRNFL0NG000101')
    expect(truckSchema.safeParse({ unit: 'T-1', vin: 'IOQ' }).success).toBe(false)
  })
  it('parses decimal measurements and rejects non-positive values', () => {
    expect(trailerSchema.parse({ unit: 'TR', enclosed: false, winch: true, slots: '2', usable_ft: '40.5' }).usable_ft).toBe(40.5)
    expect(trailerSchema.safeParse({ unit: 'TR', enclosed: false, winch: false, usable_ft: '0' }).success).toBe(false)
    expect(trailerSchema.safeParse({ unit: 'TR', enclosed: false, winch: false, slots: '1.5' }).success).toBe(false)
  })
})
