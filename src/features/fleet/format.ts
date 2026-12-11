const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

/** Formats a decimal measurement, showing "Unknown" when data is missing. */
export function formatMeasure(value: number | null | undefined, unit: 'lb' | 'ft' | 'in' | 'mpg'): string {
  if (value === null || value === undefined) return 'Unknown'
  return `${nf.format(value)} ${unit}`
}
