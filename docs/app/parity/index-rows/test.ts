import { describeParity } from '../expectParity'
import { describeLayout } from '../expectLayout'
import { cases } from './cases'

describeParity(import.meta.filename, cases)
// Every rule, and every text where the web's sits: keys, titles, metas, deks, the header and the footer.
describeLayout(import.meta.filename, cases)
