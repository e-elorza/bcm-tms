import { z } from 'zod'

const schema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
})

export function readEnv(source: Record<string, unknown>) {
  const parsed = schema.safeParse(source)
  if (!parsed.success) {
    throw new Error('Missing Supabase configuration. Copy .env.example to .env.local and fill in values from `supabase status`.')
  }
  return parsed.data
}
