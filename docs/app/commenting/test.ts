import { devices, expect, test, type Page } from '@playwright/test'
import { selectByTouch, selectWords, wordsAt } from '../selecting'

/*
 * Commenting where it goes wrong, which no demo shows: a comment that is
 * refused, or whose panel is gone before the answer comes; Escape over begun
 * words; more than one text, or panel, on a page; and a toolbar over an
 * editor, which has a selection of its own.
 */

const panel = (page: Page, name?: string) => page.getByRole('complementary', { name })
const box = (page: Page) => page.getByRole('textbox', { name: 'Your comment' })
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const posted = (page: Page) => page.getByRole('log', { name: 'Posted' })

async function open(page: Page, name: string) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`/commenting/${name}`)
  await page.waitForLoadState('networkidle')
}

/** Opens a case with the page's timers in the test's hands: how slow a machine is says nothing then. */
async function stopClock(page: Page, name: string) {
  await page.clock.install({ time: 0 })
  await open(page, name)
  await page.clock.pauseAt(24 * 60 * 60 * 1000)
}

test.describe('words kept until they are posted', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  /** The forms that say that they are busy, and what was wrong, from over the panel. */
  const busy = ['busy form', 'busy handler', 'busy handler that closes']

  /** Opens one of the forms, writes in it and posts that. */
  async function post(page: Page, kind: string, words: string) {
    await press(page, `Open ${kind}`)
    await expect(box(page)).toHaveValue('')
    await box(page).fill(words)
    await press(page, 'Post')
  }

  test('a form that closes at once has posted them: they are not there to be posted again', async ({ page }) => {
    await open(page, 'posting')
    await post(page, 'closes at once', 'One')
    await expect(posted(page)).toHaveText('One')
    await expect(panel(page)).toHaveCount(0)
    await press(page, 'Open closes at once')
    await expect(box(page)).toHaveValue('')
  })

  for (const kind of ['closes when posted', 'action', 'busy handler that closes']) {
    test(`nor after one that closes once it is posted: ${kind}`, async ({ page }) => {
      await open(page, 'posting')
      await post(page, kind, 'Two')
      await press(page, 'Take it')
      await expect(posted(page)).toHaveText('Two')
      await expect(panel(page)).toHaveCount(0)
      await press(page, `Open ${kind}`)
      await expect(box(page)).toHaveValue('')
    })
  }

  for (const kind of ['stays', 'action', 'form', 'wrapped', 'busy', ...busy]) {
    test(`nor where somebody closes the panel while it posts: ${kind}`, async ({ page }) => {
      await open(page, 'posting')
      await post(page, kind, 'Three')
      await press(page, 'Close')
      await press(page, 'Take it')
      await expect(posted(page)).toHaveText('Three')
      await press(page, `Open ${kind}`)
      await expect(box(page)).toHaveValue('')
    })
  }

  for (const kind of ['stays', 'form', 'wrapped', 'busy', 'busy form', 'busy handler']) {
    test(`refused, they are still in the box, and kept: ${kind}`, async ({ page }) => {
      await open(page, 'posting')
      await post(page, kind, 'Four')
      await press(page, 'Refuse it')
      if (kind !== 'stays') await expect(page.getByText('That was refused.')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Post', exact: true })).toBeVisible()
      await expect(box(page)).toHaveValue('Four')
      await press(page, 'Close')
      await press(page, `Open ${kind}`)
      await expect(box(page)).toHaveValue('Four')
      // And taken the next time, they go.
      await press(page, 'Post')
      await press(page, 'Take it')
      await expect(posted(page)).toHaveText('Four')
      await expect(box(page)).toHaveValue('')
      await press(page, 'Close')
      await press(page, `Open ${kind}`)
      await expect(box(page)).toHaveValue('')
    })
  }

  for (const kind of ['stays', 'form', 'wrapped', ...busy]) {
    test(`refused once the panel is shut, they are there as it opens again: ${kind}`, async ({ page }) => {
      await open(page, 'posting')
      await post(page, kind, 'Five')
      await press(page, 'Close')
      await press(page, 'Refuse it')
      await press(page, `Open ${kind}`)
      await expect(box(page)).toHaveValue('Five')
      await press(page, 'Close')
      await press(page, `Open ${kind}`)
      await expect(box(page)).toHaveValue('Five')
    })
  }

  test('an action that throws takes the form with it, and the words are there as it is drawn again', async ({ page }) => {
    await open(page, 'posting')
    await post(page, 'action', 'Four')
    await press(page, 'Refuse it')
    await page.getByRole('button', { name: 'Try again' }).evaluate((button) => (button as HTMLElement).click())
    await expect(box(page)).toHaveValue('Four')
  })

  test('a form that is stopped, for something else in it, has sent nothing', async ({ page }) => {
    await open(page, 'posting')
    await post(page, 'two fields', 'Five')
    await expect(page.getByText('Say which section it is about.')).toBeVisible()
    await press(page, 'Close')
    await press(page, 'Open two fields')
    await expect(box(page)).toHaveValue('Five')
    await page.getByRole('textbox', { name: 'Section' }).fill('4')
    await press(page, 'Post')
    await press(page, 'Take it')
    await expect(posted(page)).toHaveText('Five')
    await expect(box(page)).toHaveValue('')
  })

  test('a form the app stops, to ask first, has sent nothing: the words are kept until somebody says yes', async ({ page }) => {
    await open(page, 'posting')
    await post(page, 'asks first', 'Six')
    await expect(page.getByText('Post this to everybody?')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await press(page, 'Open asks first')
    await expect(box(page)).toHaveValue('Six')
    // And then they are on their way, whoever sends them.
    await press(page, 'Post')
    await press(page, 'Yes, post it')
    await press(page, 'Close')
    await press(page, 'Take it')
    await expect(posted(page)).toHaveText('Six')
    await press(page, 'Open asks first')
    await expect(box(page)).toHaveValue('')
  })

  test('nor has one it stops because something is begun in it', async ({ page }) => {
    await open(page, 'posting')
    await press(page, 'Open settles')
    await box(page).fill('Seven')
    await press(page, 'Settle')
    await expect(page.getByText('Post your answer first.')).toBeVisible()
    await expect(box(page)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await press(page, 'Open settles')
    await expect(box(page)).toHaveValue('Seven')
  })

  for (const kind of ['stays', 'form', 'wrapped', 'busy', ...busy]) {
    test(`words put right while they post are the ones in the box if they are refused: ${kind}`, async ({ page }) => {
      await open(page, 'posting')
      await post(page, kind, 'Dues are to high')
      await box(page).fill('Dues are too high')
      await press(page, 'Refuse it')
      if (kind !== 'stays') await expect(page.getByText('That was refused.')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Post', exact: true })).toBeVisible()
      await expect(box(page)).toHaveValue('Dues are too high')
      await press(page, 'Close')
      await press(page, `Open ${kind}`)
      await expect(box(page)).toHaveValue('Dues are too high')
    })
  }

  test('and so they are with the panel shut before the answer comes', async ({ page }) => {
    await open(page, 'posting')
    await post(page, 'stays', 'Dues are to high')
    await box(page).fill('Dues are too high')
    await press(page, 'Close')
    await press(page, 'Refuse it')
    await press(page, 'Open stays')
    await expect(box(page)).toHaveValue('Dues are too high')
  })

  for (const [answer, left] of [['Take it', 'One'], ['Refuse it', 'One\n\nTwo']]) {
    test(`of two on their way, one after the other, the first comes back, and the second too if it has to: ${answer}`, async ({ page }) => {
      await open(page, 'posting')
      await post(page, 'stays', 'One')
      await press(page, 'Close')
      await post(page, 'stays', 'Two')
      await press(page, 'Refuse it')
      await expect(box(page)).toHaveValue('One')
      // Nothing of it is selected, for the next letter to take its place.
      expect(await box(page).evaluate((element: HTMLTextAreaElement) => [element.selectionStart, element.selectionEnd])).toEqual([3, 3])
      await press(page, answer)
      await expect(page.getByRole('button', { name: 'Post', exact: true })).toBeVisible()
      await expect(box(page)).toHaveValue(left)
      await press(page, 'Close')
      await press(page, 'Open stays')
      await expect(box(page)).toHaveValue(left)
    })
  }

  for (const kind of ['stays', 'form', 'wrapped', ...busy]) {
    for (const [since, now] of [['', 'One'], ['Two', 'One\n\nTwo']]) {
      test(`refused with the panel open again, they are ${since ? 'before what was written there' : 'in the empty box'}: ${kind}`, async ({ page }) => {
        await open(page, 'posting')
        await post(page, kind, 'One')
        await press(page, 'Close')
        // Drawn with the words of another on their way, it has sent nothing.
        await press(page, `Open ${kind}`)
        await expect(box(page)).toHaveValue('')
        if (since) await box(page).fill(since)
        await press(page, 'Refuse it')
        await expect(box(page)).toHaveValue(now)
        await press(page, 'Close')
        await press(page, `Open ${kind}`)
        await expect(box(page)).toHaveValue(now)
      })
    }

    test(`words put right are not taken for posted because the panel was opened again: ${kind}`, async ({ page }) => {
      await open(page, 'posting')
      await post(page, kind, 'Dues are to high')
      await box(page).fill('Dues are too high')
      await press(page, 'Close')
      await press(page, `Open ${kind}`)
      await expect(box(page)).toHaveValue('Dues are too high')
      await press(page, 'Close')
      await press(page, 'Take it')
      await expect(posted(page)).toHaveText('Dues are to high')
      await press(page, `Open ${kind}`)
      await expect(box(page)).toHaveValue('Dues are too high')
    })
  }

  for (const kind of ['stays', 'wrapped', 'busy form', 'busy handler']) {
    test(`posted again after a refusal, a box that opens under the old error doesn’t offer them: ${kind}`, async ({ page }) => {
      await open(page, 'posting')
      await post(page, kind, 'One')
      await press(page, 'Refuse it')
      await expect(page.getByRole('button', { name: 'Post', exact: true })).toBeVisible()
      await press(page, 'Post')
      await press(page, 'Close')
      await press(page, `Open ${kind}`)
      await expect(box(page)).toHaveValue('')
      await press(page, 'Take it')
      await expect(posted(page)).toHaveText('One')
      await expect(box(page)).toHaveValue('')
    })
  }

  for (const kind of ['stays', 'form', 'busy', 'busy handler']) {
    for (const answer of ['Take it', 'Refuse it']) {
      test(`forgotten while they post, they are nowhere once that ends: ${kind}, ${answer}`, async ({ page }) => {
        await open(page, 'posting')
        await post(page, kind, 'Private')
        if (answer === 'Take it') await box(page).fill('Private, and more')
        await press(page, 'Forget all')
        await press(page, answer)
        await expect(page.getByRole('button', { name: 'Post', exact: true })).toBeVisible()
        await press(page, 'Close')
        await press(page, `Open ${kind}`)
        await expect(box(page)).toHaveValue('')
      })
    }
  }

  test('in a box somebody has emptied since, refused words come back before the new ones', async ({ page }) => {
    await open(page, 'posting')
    await post(page, 'stays', 'Six')
    await box(page).fill('')
    await box(page).fill('Seven')
    await press(page, 'Refuse it')
    await expect(box(page)).toHaveValue('Six\n\nSeven')
  })

  test('refused with the panel open again, they come back before what was written since', async ({ page }) => {
    await open(page, 'posting')
    await post(page, 'stays', 'Six')
    await press(page, 'Close')
    await press(page, 'Open stays')
    await expect(box(page)).toHaveValue('')
    await box(page).fill('Seven')
    // An answer comes without a press: focus stays in the box.
    await page.getByRole('button', { name: 'Refuse it' }).evaluate((button) => (button as HTMLElement).click())
    await expect(box(page)).toHaveValue('Six\n\nSeven')
    // The caret is where it was, in the word somebody is writing.
    await page.keyboard.type(' and on')
    await expect(box(page)).toHaveValue('Six\n\nSeven and on')
  })

  for (const kind of ['stays', 'action', 'form', 'wrapped', 'busy', 'busy form', 'busy handler']) {
    test(`words written while others are posted stay, as something begun of their own: ${kind}`, async ({ page }) => {
      await open(page, 'posting')
      await post(page, kind, 'Eight')
      await expect(page.getByRole('button', { name: 'Posting' })).toBeVisible()
      await box(page).fill('Nine')
      await press(page, 'Take it')
      await expect(posted(page)).toHaveText('Eight')
      if (kind !== 'action') {
        await expect(page.getByRole('button', { name: 'Post', exact: true })).toBeVisible()
        await expect(box(page)).toHaveValue('Nine')
        await press(page, 'Close')
      }
      await press(page, `Open ${kind}`)
      await expect(box(page)).toHaveValue('Nine')
    })
  }

  test('a refused comment stays in a box that keeps nothing, too', async ({ page }) => {
    await open(page, 'posting')
    await post(page, 'plain', 'Ten')
    await press(page, 'Refuse it')
    await expect(page.getByText('That was refused.')).toBeVisible()
    await expect(box(page)).toHaveValue('Ten')
    await press(page, 'Post')
    await press(page, 'Take it')
    await expect(posted(page)).toHaveText('Ten')
    await expect(box(page)).toHaveValue('')
  })

  test('a form thrown away drops what was begun in it', async ({ page }) => {
    await open(page, 'posting')
    await press(page, 'Open stays')
    await box(page).fill('Eleven')
    await box(page).evaluate((element) => (element as HTMLTextAreaElement).form!.reset())
    await expect(box(page)).toHaveValue('')
    await press(page, 'Close')
    await press(page, 'Open stays')
    await expect(box(page)).toHaveValue('')
  })

  for (const [one, other] of [['stays', 'other'], ['form', 'another form']]) {
    test(`another name is another box: ${one}`, async ({ page }) => {
      await open(page, 'posting')
      await press(page, `Open ${one}`)
      await box(page).fill('About one thing')
      await press(page, `Open ${other}`)
      await expect(box(page)).toHaveValue('')
      await box(page).fill('About another')
      await press(page, `Open ${one}`)
      await expect(box(page)).toHaveValue('About one thing')
      await press(page, `Open ${other}`)
      await expect(box(page)).toHaveValue('About another')
    })
  }

  for (const [one, other] of [['form', 'another form'], ['busy form', 'another busy form'], ['wrapped form', 'another wrapped form'], ['busy handler', 'busy handler that closes']]) {
    for (const answer of ['Take it', 'Refuse it']) {
      for (const before of [false, true]) {
        test(`an answer to one comment leaves another in the same form alone, ${before ? 'begun before' : 'written since'}: ${one}, ${answer}`, async ({ page }) => {
          await open(page, 'posting')
          if (before) {
            await press(page, `Open ${other}`)
            await box(page).fill('A long one about another thing')
          }
          await post(page, one, 'One')
          await press(page, `Open ${other}`)
          if (!before) await box(page).fill('A long one about another thing')
          await expect(box(page)).toHaveValue('A long one about another thing')
          await press(page, answer)
          await expect(page.getByRole('button', { name: 'Post', exact: true })).toBeVisible()
          await expect(box(page)).toHaveValue('A long one about another thing')
          await press(page, 'Close')
          await press(page, `Open ${other}`)
          await expect(box(page)).toHaveValue('A long one about another thing')
          await press(page, `Open ${one}`)
          await expect(box(page)).toHaveValue(answer === 'Take it' ? '' : 'One')
        })
      }
    }
  }

  test('of two posted from one form, one after the other, the first is still there if it was refused, where the action is wrapped', async ({ page }) => {
    await open(page, 'posting')
    await post(page, 'wrapped form', 'One')
    await press(page, 'Open another wrapped form')
    await box(page).fill('Two')
    await press(page, 'Refuse it')
    await press(page, 'Post')
    await press(page, 'Take it')
    await expect(posted(page)).toHaveText('Two')
    await expect(box(page)).toHaveValue('')
    await press(page, 'Open wrapped form')
    await expect(box(page)).toHaveValue('One')
  })

  test('somebody’s own press on a reset button throws away what is in the box, whatever is posting', async ({ page }) => {
    await open(page, 'posting')
    await press(page, 'Open busy form')
    await box(page).fill('Begun')
    await press(page, 'Throw away')
    await expect(box(page)).toHaveValue('')
    // While another comment is on its way from the same form.
    await post(page, 'busy form', 'One')
    await press(page, 'Open another busy form')
    await box(page).fill('Two')
    await press(page, 'Throw away')
    await expect(box(page)).toHaveValue('')
    await press(page, 'Take it')
    await expect(posted(page)).toHaveText('One')
    await press(page, 'Close')
    await press(page, 'Open another busy form')
    await expect(box(page)).toHaveValue('')
    // And while its own is: that one still comes back if it is refused, and what is written after the press stays.
    await box(page).fill('Three')
    await press(page, 'Post')
    await box(page).fill('Three and more')
    await press(page, 'Throw away')
    await expect(box(page)).toHaveValue('')
    await box(page).fill('Four')
    await press(page, 'Refuse it')
    await expect(box(page)).toHaveValue('Three\n\nFour')
  })

  test('a box is required, unless the form can be sent for something else', async ({ page }) => {
    await open(page, 'posting')
    await press(page, 'Open form')
    await expect(box(page)).toHaveAttribute('required')
    await press(page, 'Open plain')
    await expect(box(page)).not.toHaveAttribute('required')
  })
})

test.describe('Escape in a Docked Panel', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('does nothing over words in a box whose value the app holds', async ({ page }) => {
    await open(page, 'panels')
    await press(page, 'Open first')
    await page.getByRole('textbox', { name: 'Given back' }).fill('')
    const held = page.getByRole('textbox', { name: 'Held by the app' })
    await held.fill('Begun')
    await page.keyboard.press('Escape')
    await expect(panel(page, 'First')).toBeVisible()
    await expect(held).toHaveValue('Begun')
    await held.fill('')
    await page.keyboard.press('Escape')
    await expect(panel(page, 'First')).toHaveCount(0)
  })

  test('does nothing over words the server refused and gave back', async ({ page }) => {
    await open(page, 'panels')
    await press(page, 'Open first')
    await expect(page.getByRole('textbox', { name: 'Given back' })).toHaveValue('What the server gave back')
    await page.keyboard.press('Escape')
    await expect(panel(page, 'First')).toBeVisible()
    await page.getByRole('textbox', { name: 'Given back' }).fill('')
    await page.keyboard.press('Escape')
    await expect(panel(page, 'First')).toHaveCount(0)
  })

  test('closes it over words that are kept, which are there as it opens again', async ({ page }) => {
    await open(page, 'panels')
    await press(page, 'Open second')
    const kept = page.getByRole('textbox', { name: 'Kept' })
    await kept.fill('Begun')
    await page.keyboard.press('Escape')
    await expect(panel(page, 'Second')).toHaveCount(0)
    await press(page, 'Open second')
    await expect(kept).toHaveValue('Begun')
  })

  test('closes one of two: the one focus is in, or the last that opened', async ({ page }) => {
    await open(page, 'panels')
    const answered = () => page.evaluate(() => (window as { answered?: boolean[] }).answered)
    await page.evaluate(() => {
      const seen: boolean[] = []
      Object.assign(window, { answered: seen })
      window.addEventListener('keydown', (event) => event.key === 'Escape' && setTimeout(() => seen.push(event.defaultPrevented)))
    })
    await press(page, 'Open first')
    await page.getByRole('textbox', { name: 'Given back' }).fill('')
    await press(page, 'Open second')
    await panel(page, 'First').focus()
    await page.keyboard.press('Escape')
    await expect(panel(page, 'First')).toHaveCount(0)
    await expect(panel(page, 'Second')).toBeVisible()
    // It says so, to whatever else on the page listens for the key.
    await expect.poll(answered).toEqual([true])

    await press(page, 'Open first')
    await page.getByRole('textbox', { name: 'Given back' }).fill('')
    await page.evaluate(() => (document.activeElement as HTMLElement).blur())
    await page.keyboard.press('Escape')
    await expect(panel(page, 'First')).toHaveCount(0)
    await expect(panel(page, 'Second')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel(page, 'Second')).toHaveCount(0)
  })

  test('focus stays in it when what had it takes itself away', async ({ page }) => {
    await open(page, 'panels')
    await press(page, 'Open first')
    const settle = page.getByRole('button', { name: 'Settle' })
    await settle.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByText('Settled.')).toBeVisible()
    await expect(panel(page, 'First')).toBeFocused()
  })
})

test.describe('selecting in a text', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  const heard = (page: Page, name = 'rules') => page.getByRole('list', { name: `Heard of ${name}` }).getByRole('listitem')
  const whole = 'Members water by hand in the early morning. / Dues are $25 a season. They are due on May 1.'

  test('is heard of once it has rested, and not on its way', async ({ page }) => {
    await stopClock(page, 'text')
    // As a phone's handles move it: a word at a time, and nothing says when they are let go of.
    for (const words of ['Members', 'Members water', 'Members water by', 'Members water by hand']) {
      await selectByTouch(page, words)
      await page.clock.runFor(190)
    }
    await expect(heard(page)).toHaveCount(0)
    await page.clock.runFor(20)
    await expect(heard(page)).toHaveText(['Members water by hand'])
  })

  test('is not over while a pen is down, as while a mouse button is', async ({ page }) => {
    await open(page, 'text')
    const client = await page.context().newCDPSession(page)
    const { start, end } = await wordsAt(page, 'by hand')
    const pen = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', { x, y }: { x: number; y: number }) =>
      client.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen' })
    await pen('mousePressed', start)
    await pen('mouseMoved', { x: (start.x + end.x) / 2, y: start.y })
    await pen('mouseMoved', end)
    await expect.poll(() => page.evaluate(() => document.getSelection()!.toString())).toBe('by hand')
    await page.waitForTimeout(500)
    await expect(heard(page)).toHaveCount(0)
    await pen('mouseReleased', end)
    await expect(heard(page)).toHaveText(['by hand'])
  })

  test('all of the page is all of the text, where it has one', async ({ page }) => {
    await open(page, 'text')
    await page.keyboard.press('Control+A')
    await expect(heard(page)).toHaveText([whole])
  })

  test('from before a text to after it is all of it', async ({ page }) => {
    await open(page, 'text')
    await page.evaluate(() => {
      const [before, after] = ['before', 'after'].map((id) => document.getElementById(id)!.firstChild!)
      document.getSelection()!.setBaseAndExtent(before, 3, after, 5)
    })
    await expect(heard(page)).toHaveText([whole])
  })

  test('words of two texts are about neither', async ({ page }) => {
    await open(page, 'texts')
    await page.keyboard.press('Control+A')
    await page.waitForTimeout(400)
    await expect(heard(page)).toHaveCount(0)
    await expect(heard(page, 'notes')).toHaveCount(0)
    // From one into the other, neither: and either by itself again.
    const across = (from: number, to: number) =>
      page.evaluate(
        ([one, other]) => {
          const paragraphs = document.querySelectorAll('[data-fgd-paragraph]')
          document.getSelection()!.setBaseAndExtent(paragraphs[one].firstChild!, 0, paragraphs[other].firstChild!, 7)
        },
        [from, to]
      )
    await across(1, 2)
    await page.waitForTimeout(400)
    await expect(heard(page)).toHaveCount(0)
    await expect(heard(page, 'notes')).toHaveCount(0)
    await across(2, 2)
    await expect(heard(page, 'notes')).toHaveText(['Members'])
    await expect(heard(page)).toHaveCount(0)
  })

  test('words selected before the page’s JavaScript is there are heard of once it is', async ({ page }) => {
    let go = () => {}
    const held = new Promise<void>((resolve) => (go = resolve))
    await page.route(/\.js(\?|$)/, async (request) => {
      await held
      await request.continue()
    })
    await page.goto('/commenting/text', { waitUntil: 'commit' })
    await page.locator('#after').waitFor()
    await selectByTouch(page, 'by hand')
    await page.waitForTimeout(300)
    go()
    await expect(heard(page)).toHaveText(['by hand'])
    await expect(page.getByRole('button', { name: 'Comment on rules' })).toBeEnabled()
  })

  test('Escape in the toolbar goes to where somebody came from this time', async ({ page }) => {
    await open(page, 'text')
    const [one, another, tool] = ['One button', 'Another button', 'Comment on rules'].map((name) => page.getByRole('button', { name }))
    await selectWords(page, 'by hand')
    await expect(tool).toBeEnabled()
    await one.focus()
    await page.keyboard.press('Alt+F10')
    await expect(tool).toBeFocused()
    // A tool is used, and takes them somewhere else, from where they come back by Tab.
    await page.keyboard.press('Enter')
    await another.focus()
    await page.keyboard.press('Tab')
    await expect(tool).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(another).toBeFocused()
  })
})

test.describe('with a finger', () => {
  test.use({ viewport: devices['Pixel 7'].viewport, hasTouch: true, isMobile: true })

  const heard = (page: Page) => page.getByRole('list', { name: 'Heard of rules' }).getByRole('listitem')

  test('nothing is heard of words, and the page stays, while it is down', async ({ page }) => {
    await stopClock(page, 'text')
    // The words at the window's foot, where the bar comes: with a window's height on both sides, they can be.
    await page.addStyleTag({ content: 'main::before, main::after { content: ""; block-size: 100vh }' })
    const words = page.locator('[data-fgd-paragraph="1"]')
    await words.evaluate((paragraph) => window.scrollTo({ top: paragraph.getBoundingClientRect().bottom + window.scrollY - window.innerHeight, behavior: 'instant' }))
    const scrolled = () => page.evaluate(() => window.scrollY)
    const start = await scrolled()
    const client = await page.context().newCDPSession(page)
    const { x, y } = (await words.boundingBox())!
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x + 20, y: y + 10 }] })
    await selectByTouch(page, 'They are')
    await page.clock.runFor(5000)
    await expect(heard(page)).toHaveCount(0)
    expect(await scrolled()).toBe(start)

    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    // A finger that lifts lets a selection go as a tap would: it is made again, as the phone leaves it.
    await selectByTouch(page, 'They are')
    await page.clock.runFor(210)
    await expect(heard(page)).toHaveText(['They are'])
    // The page waits for longer: on a phone they may have hold of a handle, and say nothing of it.
    await page.clock.runFor(700)
    expect(await scrolled()).toBe(start)
    await page.clock.runFor(200)
    await expect.poll(scrolled).toBeGreaterThan(start)
  })

  test('words are heard of after one lifts from something that has left the page', async ({ page }) => {
    await open(page, 'text')
    await page.evaluate(() => {
      const over = document.createElement('div')
      over.id = 'over'
      over.style.cssText = 'position: fixed; inset: 0; z-index: 99'
      document.body.append(over)
    })
    const client = await page.context().newCDPSession(page)
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 60, y: 60 }] })
    await page.evaluate(() => document.getElementById('over')!.remove())
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await selectByTouch(page, 'They are')
    await expect(heard(page)).toHaveText(['They are'])
  })
})

test.describe('a toolbar over an editor', () => {
  test('says so once something is selected there, and hands its tools over', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await open(page, 'editor')
    const bold = page.getByRole('button', { name: 'Bold' })
    const toolbar = page.getByRole('toolbar', { name: 'Formatting' })
    await expect(bold).toBeDisabled()
    await expect(page.getByText('Select words to format them.')).toBeVisible()
    await expect(toolbar).toHaveAccessibleDescription('Select words to format them.')
    // Alt+F10 is an Annotated Text's to answer: an editor says what its own keys are.
    await expect(toolbar).not.toHaveAttribute('aria-keyshortcuts')

    await page.getByRole('textbox', { name: 'The note' }).dblclick({ position: { x: 20, y: 10 } })
    await expect(bold).toBeEnabled()
    await expect(page.getByRole('status')).toHaveText('You can format what you selected.')
    await expect(page.getByText('You can format what you selected.').last()).toBeVisible()
    await expect(page.getByText('Select words to format them.')).toBeHidden()
    await expect(toolbar).toHaveAccessibleDescription('You can format what you selected.')
    await expect(page.getByRole('button', { name: 'Link' })).toBeDisabled()

    // The press leaves the editor its selection, and gives the app no range of ours.
    await bold.click()
    await expect(page.getByRole('log')).toHaveText('Bold: null, Members')
    expect(await page.evaluate(() => document.getSelection()!.toString())).toBe('Members')
    // Escape is the editor's own.
    await bold.focus()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('textbox', { name: 'The note' })).toBeFocused()
  })
})

test('a third click takes a paragraph whole, over what is only read out in it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/preview/overlays/docked-panel/demos/review')
  await page.waitForLoadState('networkidle')
  const { start } = await wordsAt(page, 'Notice of each')
  await page.mouse.click(start.x, start.y, { clickCount: 3 })
  // Where a line or a change ends, browsers differ on the blank.
  const seen = (words: string) => words.replace(/\s+/g, '')
  const paragraph = await page.locator('#article-4-3 [data-fgd-paragraph]').evaluate((element) => {
    const copy = element.cloneNode(true) as HTMLElement
    copy.querySelectorAll('[data-fgd-aside]').forEach((aside) => aside.remove())
    return copy.textContent!
  })
  expect(seen(paragraph)).toMatch(/^Section3\.Notice\..*\.$/)
  expect(seen(await page.evaluate(() => document.getSelection()!.toString()))).toBe(seen(paragraph))
  await expect(page.getByRole('button', { name: 'Comment', exact: true })).toBeEnabled()
})

test('with Shift, a third click is the browser’s own', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  const seen: string[] = []
  for (const alone of [true, false]) {
    await page.goto('/preview/overlays/docked-panel/demos/review')
    await page.waitForLoadState('networkidle')
    // What it does by itself, where nothing here hears of a click.
    if (alone) await page.evaluate(() => window.addEventListener('click', (event) => event.stopPropagation(), true))
    const [{ start }, { start: end }] = await Promise.all([wordsAt(page, 'at least quarterly'), wordsAt(page, 'Notice of each')])
    await page.mouse.click(start.x, start.y)
    await page.keyboard.down('Shift')
    await page.mouse.click(end.x, end.y, { clickCount: 3 })
    await page.keyboard.up('Shift')
    seen.push(await page.evaluate(() => document.getSelection()!.toString()))
  }
  expect(seen[1]).toBe(seen[0])
})

test('the page stays where it is for words that end above the window', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 600 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/preview/overlays/docked-panel/demos/review')
  await page.waitForLoadState('networkidle')
  const first = page.locator('#article-4-1 [data-fgd-paragraph]')
  const other = page.locator('#article-6-2 [data-fgd-paragraph]')
  await first.click({ position: { x: 60, y: 14 } })
  // From one article into another that is further on: what counts is what is in the first, and that is out of sight by now.
  await other.evaluate((paragraph) => window.scrollTo({ top: paragraph.getBoundingClientRect().top + window.scrollY - 200, behavior: 'instant' }))
  const scrolled = () => page.evaluate(() => window.scrollY)
  const start = await scrolled()
  expect(await page.locator('#article-4').evaluate((title) => title.parentElement!.getBoundingClientRect().bottom)).toBeLessThan(0)
  await page.keyboard.down('Shift')
  await other.click({ position: { x: 60, y: 14 } })
  await page.keyboard.up('Shift')
  await expect(page.getByRole('button', { name: 'Comment', exact: true })).toBeEnabled()
  await page.waitForTimeout(300)
  expect(await scrolled()).toBe(start)
})
