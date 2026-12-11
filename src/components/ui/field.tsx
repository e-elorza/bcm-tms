import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const control =
  'block w-full min-h-11 rounded-md border border-slate-300 bg-white px-3 text-sm text-ink placeholder:text-slate-400 aria-[invalid=true]:border-red-500'

interface FieldShellProps {
  label: string
  error?: string
  hint?: string
  className?: string
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode
}

export function FieldShell({ label, error, hint, className, children }: FieldShellProps) {
  const id = useId()
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  return (
    <div className={cn('space-y-1', className)}>
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {error ? <p id={`${id}-err`} className="text-xs text-red-700">{error}</p> : hint ? <p id={`${id}-hint`} className="text-xs text-slate-500">{hint}</p> : null}
    </div>
  )
}

type InputFieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string }
export function InputField({ label, error, hint, className, ...props }: InputFieldProps) {
  return (
    <FieldShell label={label} error={error} hint={hint} className={className}>
      {(a) => <input {...a} {...props} className={control} />}
    </FieldShell>
  )
}

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string; options: { value: string; label: string }[] }
export function SelectField({ label, error, options, className, ...props }: SelectFieldProps) {
  return (
    <FieldShell label={label} error={error} className={className}>
      {(a) => (
        <select {...a} {...props} className={control}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
    </FieldShell>
  )
}

type TextareaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; error?: string }
export function TextareaField({ label, error, className, ...props }: TextareaFieldProps) {
  return (
    <FieldShell label={label} error={error} className={className}>
      {(a) => <textarea {...a} {...props} rows={3} className={cn(control, 'py-2')} />}
    </FieldShell>
  )
}

export function CheckboxField({ label, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const id = useId()
  return (
    <div className={cn('flex min-h-11 items-center gap-2', className)}>
      <input id={id} type="checkbox" {...props} className="size-5 accent-action" />
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
    </div>
  )
}
