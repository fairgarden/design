import { describeParity } from '../expectParity'
import { describeRhythm, type Rhythm } from '../rhythm'
import { address, blockBody, cases, colophon, copyright } from './cases'

describeParity(import.meta.filename, cases)

// The band's parts in order, across and down: blocks, brand column, sitemap, legal row, colophon.
const guide: Rhythm[string]['texts'] = [
  'Volunteer with us',
  blockBody,
  'Sign Up',
  'Riverbend Land Trust',
  address,
  'hello@riverbend.org',
  // The web pulls its social row 12 px into the margin so icons align; the email's text links start at the column.
  { text: 'Instagram', x: false },
  { text: 'Bluesky', x: false },
  'Our work',
  'Trails',
  'Conservation',
  'Get involved',
  'Events',
  'Manage preferences',
  'Privacy',
  copyright,
  colophon,
]
describeRhythm(import.meta.filename, {
  'guide-night': { texts: guide, x: true },
  'guide-paper': { texts: guide, x: true },
  'minimal-paper': { texts: ['Riverbend Land Trust', 'Our work', 'Get involved', 'Manage preferences', 'Privacy', copyright, colophon], x: true },
})
