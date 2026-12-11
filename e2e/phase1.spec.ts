import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { ADMIN, DISPATCHER, signIn } from './helpers.ts'

function localEnv() {
  const text = readFileSync('.env.local', 'utf8')
  const get = (k: string) => text.match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1]?.trim() ?? ''
  return { url: get('VITE_SUPABASE_URL'), key: get('VITE_SUPABASE_PUBLISHABLE_KEY') }
}

test('anonymous visitors are sent to sign in', async ({ page }) => {
  await page.goto('/drivers')
  await expect(page).toHaveURL(/\/sign-in$/)
  await expect(page.getByRole('heading', { name: 'Dispatch sign in' })).toBeVisible()
})

test('anonymous API reads and writes fail', async ({ request }) => {
  const { url, key } = localEnv()
  const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
  const read = await request.get(`${url}/rest/v1/drivers?select=id`, { headers })
  expect(read.status()).toBe(401)
  const write = await request.post(`${url}/rest/v1/drivers`, { headers, data: { name: 'Anon' } })
  expect(write.status()).toBe(401)
})

test('public sign-up is disabled', async ({ request }) => {
  const { url, key } = localEnv()
  const res = await request.post(`${url}/auth/v1/signup`, {
    headers: { apikey: key, 'Content-Type': 'application/json' },
    data: { email: 'intruder@bcm.test', password: 'NotAllowed!2026' },
  })
  expect(res.ok()).toBe(false)
})

test('wrong password shows a clear error', async ({ page }) => {
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(ADMIN.email)
  await page.getByLabel('Password').fill('wrong-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.')
})

test('dispatcher adds a fifth driver and the admin sees it live', async ({ browser }) => {
  const adminCtx = await browser.newContext()
  const dispatcherCtx = await browser.newContext()
  const admin = await adminCtx.newPage()
  const dispatcher = await dispatcherCtx.newPage()
  const name = `Fifth Driver ${Date.now()}`

  await signIn(admin, ADMIN.email)
  await admin.getByRole('link', { name: 'Drivers', exact: true }).click()
  await expect(admin.getByRole('heading', { name: 'Drivers' })).toBeVisible()
  await expect(admin.getByRole('table')).toContainText('Marcus Reed')
  await expect(admin.getByTestId('sync-state').filter({ visible: true })).toHaveText('Live')

  await signIn(dispatcher, DISPATCHER.email)
  await dispatcher.getByRole('link', { name: 'Drivers', exact: true }).click()
  await dispatcher.getByRole('button', { name: 'Add driver' }).click()
  const sheet = dispatcher.getByRole('dialog', { name: 'Add driver' })
  await sheet.getByLabel('Name').fill(name)
  await sheet.getByLabel('Home base').fill('Denver, CO')
  await sheet.getByRole('button', { name: 'Save' }).click()
  await expect(sheet).toBeHidden()
  await expect(dispatcher.getByRole('table')).toContainText(name)

  // Realtime invalidation updates the admin's open list without a reload.
  await expect(admin.getByRole('table')).toContainText(name, { timeout: 10_000 })

  await adminCtx.close()
  await dispatcherCtx.close()
})

test('validation errors are shown inline', async ({ page }) => {
  await signIn(page, DISPATCHER.email)
  await page.getByRole('link', { name: 'Drivers', exact: true }).click()
  await page.getByRole('button', { name: 'Add driver' }).click()
  const sheet = page.getByRole('dialog', { name: 'Add driver' })
  await sheet.getByRole('button', { name: 'Save' }).click()
  await expect(sheet.getByText('Name is required')).toBeVisible()
})

test('dispatchers view equipment but only admins edit it', async ({ browser }) => {
  const d = await (await browser.newContext()).newPage()
  await signIn(d, DISPATCHER.email)
  await d.getByRole('link', { name: 'Trucks' }).click()
  await expect(d.getByText('view only, admins manage equipment')).toBeVisible()
  await expect(d.getByRole('button', { name: 'Add truck' })).toHaveCount(0)

  const a = await (await browser.newContext()).newPage()
  await signIn(a, ADMIN.email)
  await a.getByRole('link', { name: 'Trailers' }).click()
  const unit = `TR-${Date.now() % 100000}`
  await a.getByRole('button', { name: 'Add trailer' }).click()
  const sheet = a.getByRole('dialog', { name: 'Add trailer' })
  await sheet.getByLabel('Unit').fill(unit)
  await sheet.getByLabel('Slots').fill('2')
  await sheet.getByLabel('Usable length (ft)').fill('40.5')
  await sheet.getByRole('button', { name: 'Save' }).click()
  await expect(a.getByRole('table')).toContainText(unit)
  await expect(a.getByRole('table')).toContainText('40.5 ft')
})

test('stale edits are rejected with a compare choice', async ({ browser }) => {
  const one = await (await browser.newContext()).newPage()
  const two = await (await browser.newContext()).newPage()
  await signIn(one, ADMIN.email)
  await signIn(two, DISPATCHER.email)
  for (const p of [one, two]) {
    await p.getByRole('link', { name: 'Drivers', exact: true }).click()
    await p.getByRole('button', { name: 'Edit Sam Whitfield' }).click()
  }
  await one.getByLabel('Home base').fill('Tucson, AZ')
  await one.getByRole('button', { name: 'Save' }).click()
  await expect(one.getByRole('dialog')).toBeHidden()

  await two.getByLabel('Home base').fill('Mesa, AZ')
  await two.getByRole('button', { name: 'Save' }).click()
  await expect(two.getByRole('alert')).toContainText('changed since you opened it')
  await expect(two.getByLabel('Home base')).toHaveValue('Mesa, AZ')
})

test('signing out clears access', async ({ page }) => {
  await signIn(page, DISPATCHER.email)
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/sign-in$/)
  await page.goto('/drivers')
  await expect(page).toHaveURL(/\/sign-in$/)
})

for (const width of [390, 768, 1280]) {
  test(`no page-level horizontal scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await signIn(page, ADMIN.email)
    for (const path of ['/', '/drivers', '/trucks', '/trailers', '/staff']) {
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0)
    }
  })
}
