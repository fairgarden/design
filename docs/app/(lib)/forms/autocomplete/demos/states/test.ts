import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'
import { expectOpenGraph } from '../../../../og'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

async function openDemo(page: Page) {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // Scope to the preview: the code panel repeats the demo's text in its source.
  const preview = page.locator('.demo').first().locator('[class*="__preview"]').first()
  return preview
}

test('states labels every field and disables the county', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await openDemo(page)

  await expect(demo.getByRole('combobox')).toHaveCount(5)
  await expect(demo.getByRole('combobox', { name: 'Street Address' })).toHaveAttribute(
    'placeholder',
    'Start with the number…',
  )
  await expect(demo.getByText('Pick a suggestion or keep typing.')).toBeVisible()
  await expect(demo.getByRole('combobox', { name: 'Meeting Place' })).toHaveAttribute(
    'placeholder',
    'Town or park…',
  )
  await expect(demo.getByRole('button', { name: 'Show suggestions' })).toHaveCount(1)
  await expect(demo.getByRole('combobox', { name: 'Nearest Station' })).toBeEnabled()
  await expect(demo.getByRole('combobox', { name: 'Parish' })).toBeEnabled()

  const county = demo.getByRole('combobox', { name: 'County' })
  await expect(county).toBeDisabled()
  await expect(county).toHaveValue('Heron County')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('states suggests, highlights and chooses from the keyboard', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await openDemo(page)

  const street = demo.getByRole('combobox', { name: 'Street Address' })
  await street.focus()
  await page.keyboard.type('Heron')

  const listbox = page.getByRole('listbox')
  await expect(listbox).toBeVisible()
  await expect(street).toHaveAttribute('aria-expanded', 'true')
  await expect(listbox.getByRole('option')).toHaveCount(2)
  await expect(listbox.getByRole('option', { name: '3 Heron Close' })).toBeVisible()
  await expect(listbox.getByRole('option', { name: '27 Heron Way' })).toBeVisible()
  // No row is highlighted until the arrow keys move.
  await expect(listbox.locator('[role="option"][data-highlighted]')).toHaveCount(0)

  await page.keyboard.press('ArrowDown')
  await expect(listbox.getByRole('option', { name: '3 Heron Close' })).toHaveAttribute(
    'data-highlighted',
    '',
  )
  await page.keyboard.press('ArrowDown')
  await expect(listbox.getByRole('option', { name: '27 Heron Way' })).toHaveAttribute(
    'data-highlighted',
    '',
  )

  await page.keyboard.press('Enter')
  await expect(listbox).toBeHidden()
  await expect(street).toHaveValue('27 Heron Way')
  await expect(street).toBeFocused()

  // Escape closes without changing the typed text.
  await street.fill('')
  await page.keyboard.type('Marsh')
  await expect(listbox.getByRole('option')).toHaveCount(2)
  await page.keyboard.press('Escape')
  await expect(listbox).toBeHidden()
  await expect(street).toHaveValue('Marsh')
  await expect(street).toBeFocused()

  // Any text is valid: the empty row keeps what the user typed.
  await street.fill('')
  await page.keyboard.type('zzz')
  await expect(page.getByText("No matches for 'zzz'")).toBeVisible()
  await expect(street).toHaveValue('zzz')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('states chooses and clears with the pointer', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await openDemo(page)

  const street = demo.getByRole('combobox', { name: 'Street Address' })
  await street.click()
  await page.keyboard.type('Osprey')
  const listbox = page.getByRole('listbox')
  await expect(listbox.getByRole('option')).toHaveCount(1)
  await listbox.getByRole('option', { name: '9 Osprey Road' }).click()
  await expect(listbox).toBeHidden()
  await expect(street).toHaveValue('9 Osprey Road')

  // The clear × sits beside its own input; the disabled County field shows one too.
  await street.locator('xpath=..').getByRole('button', { name: 'Clear', exact: true }).click()
  await expect(street).toHaveValue('')
  await expect(street).toBeFocused()

  // The chevron opens the full, grouped list.
  const place = demo.getByRole('combobox', { name: 'Meeting Place' })
  await demo.getByRole('button', { name: 'Show suggestions' }).click()
  await expect(listbox).toBeVisible()
  await expect(place).toHaveAttribute('aria-expanded', 'true')
  await expect(listbox.getByRole('option')).toHaveCount(5)
  await expect(listbox.getByRole('group', { name: 'Towns' }).getByRole('option')).toHaveCount(3)
  await expect(listbox.getByRole('group', { name: 'Parks' }).getByRole('option')).toHaveCount(2)

  await listbox.getByRole('option', { name: 'Bexley Woods' }).click()
  await expect(listbox).toBeHidden()
  await expect(place).toHaveValue('Bexley Woods')
  await expect(place).toHaveAttribute('aria-expanded', 'false')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('states narrows grouped suggestions as the user types', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await openDemo(page)

  const place = demo.getByRole('combobox', { name: 'Meeting Place' })
  await place.focus()
  await page.keyboard.type('Ashby')
  const listbox = page.getByRole('listbox')
  await expect(listbox).toBeVisible()
  // Each group keeps only its matching rows.
  await expect(listbox.getByRole('option')).toHaveCount(2)
  await expect(listbox.getByRole('group', { name: 'Towns' }).getByRole('option')).toHaveCount(1)
  await expect(listbox.getByRole('group', { name: 'Parks' }).getByRole('option')).toHaveCount(1)
  await expect(listbox.getByRole('option', { name: 'Ashby', exact: true })).toBeVisible()
  await expect(listbox.getByRole('option', { name: 'Ashby Common' })).toBeVisible()

  // A group with no matching rows drops out, with its separator.
  await place.fill('')
  await page.keyboard.type('Woods')
  await expect(listbox.getByRole('option')).toHaveCount(1)
  await expect(listbox.getByRole('option', { name: 'Bexley Woods' })).toBeVisible()
  await expect(listbox.getByRole('group')).toHaveCount(1)
  await expect(listbox.getByRole('group', { name: 'Towns' })).toHaveCount(0)
  await expect(listbox.getByRole('separator')).toHaveCount(0)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('states shows the loading and error rows', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await openDemo(page)

  const station = demo.getByRole('combobox', { name: 'Nearest Station' })
  await station.focus()
  await page.keyboard.type('Ki')
  const searching = page.getByRole('status').filter({ hasText: 'Searching…' })
  await expect(searching).toBeVisible()
  await expect(searching).toHaveAttribute('aria-live', 'polite')
  await page.keyboard.press('Escape')
  await expect(searching).toBeHidden()

  const parish = demo.getByRole('combobox', { name: 'Parish' })
  await parish.focus()
  await page.keyboard.type('St')
  // A fetch failure shows its message instead of silently closing.
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: "Couldn't load suggestions. Keep typing or try again." }),
  ).toBeVisible()
  await expect(page.getByText("No matches for 'St'")).toHaveCount(0)
  await expect(parish).toHaveValue('St')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('states makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page, {
    portals: true,
    prepare: async ({ page, preview }) => {
      await preview.getByRole('combobox', { name: 'Meeting Place' }).fill('Ash')
      await expect(page.getByRole('listbox')).toBeVisible()
    },
  })
})
