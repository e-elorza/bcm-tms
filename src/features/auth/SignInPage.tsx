import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Navigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { InputField } from '@/components/ui/field'
import { supabase } from '@/lib/supabase'
import { useAuth } from './auth-context'

const schema = z.object({
  email: z.email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
})
type Values = z.infer<typeof schema>

export function SignInPage() {
  const { status, signOut } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema) })

  if (status === 'ready') return <Navigate to="/" replace />

  const onSubmit = handleSubmit(async (values) => {
    setError(null)
    const { error: err } = await supabase.auth.signInWithPassword(values)
    if (err) setError('Email or password is incorrect.')
  })

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">BCM Hauling LLC</p>
        <h1 className="mb-1 text-xl font-semibold">Dispatch sign in</h1>
        <p className="mb-5 text-sm text-slate-600">Access is by invitation only.</p>
        {status === 'no_access' ? (
          <div role="alert" className="mb-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            Your account does not have active access. Ask an admin to restore it.
            <Button variant="ghost" size="sm" className="ml-1 underline" onClick={() => void signOut()}>Sign out</Button>
          </div>
        ) : null}
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <InputField label="Email" type="email" autoComplete="username" error={formState.errors.email?.message} {...register('email')} />
          <InputField label="Password" type="password" autoComplete="current-password" error={formState.errors.password?.message} {...register('password')} />
          {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
          <Button type="submit" className="w-full" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </div>
    </main>
  )
}
