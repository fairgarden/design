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
  return demo
}

/** The open menu popup (portaled outside the demo) that holds the named item. */
function menuWith(page: Page, name: string) {
  return page
    .getByRole('menu')
    .filter({ has: page.getByRole('menuitem', { name: new RegExp(`^${name}(\\s|$)`) }) })
}

test.describe('wide', () => {
  // From 1024 px the bar shows one trigger per menu.
  test.use({ viewport: { width: 1280, height: 900 } })

  test('basic shows its three menus and the starting status', async ({ page }) => {
    const pageErrors: Error[] = []
    page.on('pageerror', (error) => pageErrors.push(error))

    const demo = await openDemo(page)
    const bar = demo.getByRole('menubar')
    await expect(bar).toBeVisible()
    const triggers = bar.getByRole('menuitem')
    await expect(triggers).toHaveText(['File', 'Edit', 'View Options'])
    for (const name of ['File', 'Edit', 'View Options']) {
      await expect(bar.getByRole('menuitem', { name })).toHaveAttribute('aria-expanded', 'false')
    }
    await expect(demo.getByText('No command yet. Grid on, contours off.')).toBeVisible()
    await expect(page.getByRole('menu')).toHaveCount(0)

    expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
  })

  test('basic opens, navigates and chooses from the keyboard', async ({ page }) => {
    const pageErrors: Error[] = []
    page.on('pageerror', (error) => pageErrors.push(error))

    const demo = await openDemo(page)
    const bar = demo.getByRole('menubar')
    const file = bar.getByRole('menuitem', { name: 'File' })
    const edit = bar.getByRole('menuitem', { name: 'Edit' })

    // Arrow keys move between the closed triggers.
    await file.focus()
    await page.keyboard.press('ArrowRight')
    await expect(edit).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(file).toBeFocused()

    // Enter opens the File menu on its first item.
    await page.keyboard.press('Enter')
    const fileMenu = menuWith(page, 'New survey')
    await expect(fileMenu).toBeVisible()
    await expect(file).toHaveAttribute('aria-expanded', 'true')
    const fileItem = (name: string) => fileMenu.getByRole('menuitem', { name: new RegExp(`^${name}(\\s|$)`) })
    await expect(fileItem('New survey')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(fileItem('Open survey')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    const exportAs = fileItem('Export as')
    await expect(exportAs).toBeFocused()
    await expect(exportAs).toHaveAttribute('aria-haspopup', 'menu')

    // ArrowRight on the submenu trigger opens the submenu on its first item.
    await page.keyboard.press('ArrowRight')
    const exportMenu = menuWith(page, 'CSV table')
    await expect(exportMenu).toBeVisible()
    await expect(exportMenu.getByRole('menuitem', { name: 'CSV table' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(exportMenu.getByRole('menuitem', { name: 'GPX track' })).toBeFocused()

    // Choosing runs the command and closes every menu.
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(demo.getByText('Exported a GPX track. Grid on, contours off.')).toBeVisible()
    await expect(file).toHaveAttribute('aria-expanded', 'false')

    // Escape closes without choosing and returns focus to the trigger.
    await file.focus()
    await page.keyboard.press('Enter')
    await expect(fileMenu).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(file).toBeFocused()
    await expect(demo.getByText('Exported a GPX track. Grid on, contours off.')).toBeVisible()

    expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
  })

  test('basic switches menus by pointer and keeps the disabled item focusable', async ({ page }) => {
    const pageErrors: Error[] = []
    page.on('pageerror', (error) => pageErrors.push(error))

    const demo = await openDemo(page)
    const bar = demo.getByRole('menubar')
    const file = bar.getByRole('menuitem', { name: 'File' })
    const edit = bar.getByRole('menuitem', { name: 'Edit' })

    await file.click()
    await expect(menuWith(page, 'New survey')).toBeVisible()

    // With one menu open, hovering another trigger switches to its menu.
    await edit.hover()
    const editMenu = menuWith(page, 'Undo')
    await expect(editMenu).toBeVisible()
    await expect(menuWith(page, 'New survey')).toHaveCount(0)
    await expect(edit).toHaveAttribute('aria-expanded', 'true')
    await expect(file).toHaveAttribute('aria-expanded', 'false')

    const redo = editMenu.getByRole('menuitem', { name: 'Redo (nothing to redo)' })
    await expect(redo).toHaveAttribute('aria-disabled', 'true')
    await expect(editMenu.getByRole('separator')).toHaveCount(1)

    // Keyboard navigation stops on the disabled item (Base UI keeps it
    // focusable, as APG allows, so its reason is announced), then moves on.
    await editMenu.getByRole('menuitem', { name: 'Undo' }).focus()
    await page.keyboard.press('ArrowDown')
    await expect(redo).toBeFocused()
    await expect(redo).toHaveAttribute('aria-disabled', 'true')
    await page.keyboard.press('ArrowDown')
    await expect(editMenu.getByRole('menuitem', { name: 'Clear plot' })).toBeFocused()

    // Clicking a command runs it and closes the menu.
    await editMenu.getByRole('menuitem', { name: 'Clear plot' }).click()
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(demo.getByText('Cleared the plot. Grid on, contours off.')).toBeVisible()

    // An outside press closes an open menu without choosing.
    await file.click()
    const fileMenu = menuWith(page, 'New survey')
    await expect(fileMenu).toBeVisible()
    // Press the preview's far corner: the open menu covers the status line at this
    // width, so pressing the text would land on a menu item instead.
    const preview = await demo.boundingBox()
    const menuBox = await fileMenu.boundingBox()
    const outside = { x: preview!.x + preview!.width - 4, y: preview!.y + preview!.height - 4 }
    expect(
      outside.x < menuBox!.x ||
        outside.x > menuBox!.x + menuBox!.width ||
        outside.y < menuBox!.y ||
        outside.y > menuBox!.y + menuBox!.height,
      'the press point should be outside the open menu',
    ).toBe(true)
    await page.mouse.click(outside.x, outside.y)
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(demo.getByText('Cleared the plot. Grid on, contours off.')).toBeVisible()

    expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
  })

  test('basic toggles the view options', async ({ page }) => {
    const pageErrors: Error[] = []
    page.on('pageerror', (error) => pageErrors.push(error))

    const demo = await openDemo(page)
    const view = demo.getByRole('menubar').getByRole('menuitem', { name: 'View Options' })
    await view.click()

    const viewMenu = page.getByRole('menu').filter({
      has: page.getByRole('menuitemcheckbox', { name: 'Survey grid' }),
    })
    await expect(viewMenu).toBeVisible()
    const grid = viewMenu.getByRole('menuitemcheckbox', { name: 'Survey grid' })
    const contours = viewMenu.getByRole('menuitemcheckbox', { name: 'Contour lines' })
    await expect(grid).toHaveAttribute('aria-checked', 'true')
    await expect(contours).toHaveAttribute('aria-checked', 'false')

    // By pointer.
    await contours.click()
    await expect(contours).toHaveAttribute('aria-checked', 'true')
    await expect(demo.getByText('No command yet. Grid on, contours on.')).toBeVisible()

    // By keyboard.
    await grid.focus()
    await page.keyboard.press('Enter')
    await expect(grid).toHaveAttribute('aria-checked', 'false')
    await expect(demo.getByText('No command yet. Grid off, contours on.')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(view).toBeFocused()

    expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
  })
})

test.describe('narrow', () => {
  // Below 1024 px the bar collapses into one "Menu" trigger.
  test.use({ viewport: { width: 390, height: 900 } })

  test('basic collapses into one menu of labelled groups', async ({ page }) => {
    const pageErrors: Error[] = []
    page.on('pageerror', (error) => pageErrors.push(error))

    const demo = await openDemo(page)
    const bar = demo.getByRole('menubar')
    await expect(bar.getByRole('menuitem')).toHaveText(['Menu'])
    await expect(bar.getByRole('menuitem', { name: 'File' })).toHaveCount(0)

    const trigger = bar.getByRole('menuitem', { name: 'Menu' })
    await trigger.click()
    const menu = menuWith(page, 'New survey')
    await expect(menu).toBeVisible()
    for (const name of ['File', 'Edit', 'View Options']) {
      await expect(menu.getByRole('group', { name })).toBeVisible()
    }
    await expect(
      menu.getByRole('group', { name: 'Edit' }).getByRole('menuitem', { name: 'Undo' }),
    ).toBeVisible()

    await menu.getByRole('menuitem', { name: 'Open survey' }).click()
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(demo.getByText('Opened a survey. Grid on, contours off.')).toBeVisible()

    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(menuWith(page, 'New survey')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(trigger).toBeFocused()

    expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
  })
})

test('basic makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
