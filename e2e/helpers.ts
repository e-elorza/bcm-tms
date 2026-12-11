import { expect, type Page } from '@playwright/test'

// Synthetic local accounts from supabase/seed.sql.
export const ADMIN = { email: 'admin@bcm.test', name: 'Alex Admin' }
export const DISPATCHER = { email: 'dispatcher@bcm.test', name: 'Dana Dispatcher' }
export const LOCAL_PASSWORD = 'BcmLocalDev!2026'

export async function signIn(page: Page, email: string) {
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(LOCAL_PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Board' })).toBeVisible()
}
