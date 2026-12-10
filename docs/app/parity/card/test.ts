import { describeParity } from '../expectParity'
import { describeLayout } from '../expectLayout'
import { cases } from './cases'

describeParity(import.meta.filename, cases)
describeLayout(import.meta.filename, cases)
