import { describeParity } from '../expectParity'
import { describeStyles } from '../expectStyles'
import { cases, styles } from './cases'

describeParity(import.meta.filename, cases)
describeStyles(import.meta.filename, styles)
