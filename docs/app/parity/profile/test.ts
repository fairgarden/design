import { describeParity } from '../expectParity'
import { describeLayout } from '../expectLayout'
import { describeRhythm } from '../rhythm'
import { cases } from './cases'
import { byline, date } from './content'

describeParity(import.meta.filename, cases)

// Every ring and frame drawn, and where every text sits: the author block's and the bio row's gaps, the team's grid.
// Not the bylines: the email writes the "·" before the date as text, where the web draws it as generated content.
describeLayout(import.meta.filename, Object.fromEntries(Object.entries(cases).filter(([id]) => !id.startsWith('byline'))))

// The byline's row: the initials, the name and the date after its "·", across and down.
describeRhythm(import.meta.filename, {
  byline: { texts: ['DK', byline, date], x: true },
  'byline-plain': { texts: [byline, date], x: true },
  'byline-on-night': { texts: ['DK', byline, date], x: true },
  'byline-on-forest': { texts: ['DK', byline, date], x: true },
})
