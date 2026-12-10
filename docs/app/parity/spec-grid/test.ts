import { describeParity } from '../expectParity'
import { describeLayout } from '../expectLayout'
import { cases } from './cases'

describeParity(import.meta.filename, cases)

// Every rule and text where the web's sits. Not the estimate: the web draws its dots in a ::before, the email as the cell's dotted edge.
const { estimated: _dots, ...ruled } = cases
describeLayout(import.meta.filename, ruled)
