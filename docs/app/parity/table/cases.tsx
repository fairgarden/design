import * as React from 'react'
import * as Web from '@fairgarden/design/data/table'
import * as Email from '@fairgarden/design/email/table'
import type { Check, ParityCases, Target } from '../parity'
import { grounds } from '../grounds'

export const cases: ParityCases = {}

const text = (value: string, checks: Check[]): { web: Target; email: Target; checks: Check[] } => ({
  web: { text: value },
  email: { text: value },
  checks,
})
const whole = { web: { testId: 'table' }, email: { testId: 'table' }, checks: ['box'] as Check[] }
const all: Check[] = ['paint', 'type', 'box', 'text']

interface Options {
  strategy?: 'stack' | 'fit'
  density?: 'compact' | 'default'
  grid?: boolean
  onSolid?: boolean
  caption?: boolean
  notes?: boolean
  foot?: boolean
  inactive?: number
  rows?: [string, string, string][]
}

const gifts: [string, string, string][] = [
  ['Jan 15', 'Winter food drive', '$250.00'],
  ['Apr 2', 'Community garden', '$100.00'],
  ['Jun 30', 'Where needed most', '$500.00'],
  ['Nov 28', 'Giving Tuesday match', '$300.00'],
]

/** The same table on both sides, from one description. */
function both(options: Options) {
  const { strategy, density, grid, onSolid, caption = true, notes = true, foot = true, inactive, rows = gifts } = options
  /*
   * Stacked records repeat the column labels. The web Table reads them from
   * its TableHead by element type, which a server component's children
   * (client references) don't match, so this page passes them; the email
   * reads them from the head either way (see the docs demo).
   */
  const labels = (strategy ?? 'stack') === 'stack'
  const total = rows.reduce((sum, [, , amount]) => sum + Number(amount.replace(/[$,]/g, '')), 0)
  const render = (T: typeof Web | typeof Email) => {
    // The two modules' parts take the same props used here.
    const P = T as unknown as typeof Email
    return (
      <div data-testid="table">
        <P.Table
          strategy={strategy}
          density={density}
          grid={grid}
          onSolid={onSolid}
          notes={notes ? <p>Gifts are tax-deductible to the extent allowed by law.</p> : undefined}
        >
          {caption ? (
            <P.TableCaption label="Statement 2026" note="Amounts in US dollars.">
              Your gifts in 2026
            </P.TableCaption>
          ) : null}
          <P.TableHead>
            <P.TableRow>
              <P.TableHeaderCell>Date</P.TableHeaderCell>
              <P.TableHeaderCell>Fund</P.TableHeaderCell>
              <P.TableHeaderCell numeric>Amount</P.TableHeaderCell>
            </P.TableRow>
          </P.TableHead>
          <P.TableBody>
            {rows.map(([date, designation, amount], index) => (
              <P.TableRow key={date} inactive={index === inactive}>
                <P.TableHeaderCell>{date}</P.TableHeaderCell>
                <P.TableCell label={labels ? 'Gift fund' : undefined}>{designation}</P.TableCell>
                <P.TableCell numeric label={labels ? 'Amount' : undefined}>
                  {amount}
                </P.TableCell>
              </P.TableRow>
            ))}
          </P.TableBody>
          {foot ? (
            <P.TableFoot>
              <P.TableRow>
                <P.TableHeaderCell colSpan={2}>Total</P.TableHeaderCell>
                <P.TableCell numeric label={labels ? 'Amount' : undefined}>
                  ${total.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                </P.TableCell>
              </P.TableRow>
            </P.TableFoot>
          ) : null}
        </P.Table>
      </div>
    )
  }
  return { web: () => render(Web), email: () => render(Email) }
}

/*
 * The total row's cells: the email draws the double hair's first line and
 * gap on a row of their own above, so the cells are 4 px shorter than the
 * web's (the table is the same height): their paint and type, not box.
 */
const fitTargets = [
  text('Fund', all),
  text('Amount', all),
  text('Jan 15', all),
  text('Winter food drive', ['paint', 'type', 'box']),
  text('$250.00', ['paint', 'type', 'box']),
  text('Total', ['paint', 'type']),
  text('$1,150.00', ['paint', 'type']),
  text('Your gifts in 2026', ['paint', 'type']),
  text('Statement 2026', ['paint', 'type']),
  text('Amounts in US dollars.', ['paint', 'type']),
  text('Gifts are tax-deductible to the extent allowed by law.', ['paint', 'type', 'box']),
  whole,
]

cases.fit = { ...both({ strategy: 'fit' }), targets: fitTargets }
cases['fit-compact'] = { ...both({ strategy: 'fit', density: 'compact' }), targets: fitTargets }
cases['fit-grid'] = { ...both({ strategy: 'fit', grid: true, caption: false }), targets: fitTargets.slice(0, 5).concat(whole) }
cases['fit-inactive'] = {
  ...both({ strategy: 'fit', inactive: 1, caption: false, notes: false }),
  targets: [text('Apr 2', all), text('Community garden', ['paint', 'type', 'box']), text('$100.00', ['paint', 'type']), whole],
}

// Over 10 rows: the five-row cadence.
const year: [string, string, string][] = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
].map((month) => [`${month} 1`, 'Monthly gift', '$25.00'])
cases['fit-cadence'] = {
  ...both({ strategy: 'fit', rows: year, caption: false, notes: false }),
  targets: [text('Apr 1', all), text('May 1', all), text('Jun 1', all), text('Dec 1', all), whole],
}

// A saturated field: dotted row rules.
cases['fit-on-solid'] = {
  field: 'leaf',
  ...both({ strategy: 'fit', onSolid: true, caption: false }),
  targets: [text('Jan 15', all), text('Nov 28', all), text('$300.00', ['paint', 'type', 'box']), whole],
}

// Stacked records, the default: each row a block with leaders.
cases.stack = {
  ...both({}),
  targets: [
    text('Jan 15', all),
    text('Winter food drive', ['paint', 'type', 'box']),
    text('$250.00', ['paint', 'type', 'box']),
    // The label's box is the web's flex item, the email's cell (as tall as the value's line): its ink and type.
    text('Gift fund', ['paint', 'type']),
    text('Total', all),
    text('$1,150.00', ['paint', 'type', 'box']),
    text('Your gifts in 2026', ['paint', 'type']),
    whole,
  ],
}
cases['stack-compact'] = {
  ...both({ density: 'compact', caption: false, inactive: 2 }),
  targets: [text('Jan 15', all), text('Jun 30', all), text('$500.00', ['paint', 'type', 'box']), whole],
}

// Every ground and field, both strategies.
for (const { id, ground, field } of grounds) {
  cases[`fit-on-${id}`] = {
    ground,
    field,
    ...both({ strategy: 'fit', caption: false, notes: false }),
    targets: [text('Amount', ['paint', 'type']), text('Jan 15', ['paint', 'type']), text('$250.00', ['paint', 'type']), text('Total', ['paint']), whole],
  }
  cases[`stack-on-${id}`] = {
    ground,
    field,
    ...both({ caption: false, notes: false }),
    targets: [text('Jan 15', ['paint', 'type']), text('$250.00', ['paint', 'type']), text('Total', ['paint']), whole],
  }
}
