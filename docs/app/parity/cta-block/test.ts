import { describeParity } from '../expectParity'
import { describeRhythm } from '../rhythm'
import { cases } from './cases'

describeParity(import.meta.filename, cases)

const support = 'Every gift this month is matched by the Alder Fund, up to $25,000.'
const action = 'Give to the Spring Appeal'

// Kicker → headline → support → actions, and the actions' wrap, across and down.
describeRhythm(import.meta.filename, {
  'sunburst-on-paper': { texts: ['Spring appeal', 'Keep the river wild', support, action, 'See Where It Goes'], x: true },
  'mission-on-night': { texts: ['Spring appeal', 'Land for everyone, forever', support, action], x: true },
  'saturated-amber-on-paper': { texts: ['Spring appeal', 'Double your gift today', support, action], x: true },
  'deep-forest-on-paper': { texts: ['Spring appeal', 'Become a monthly steward', support, action, 'See Where It Goes'], x: true },
})
