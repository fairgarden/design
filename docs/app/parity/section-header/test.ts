import { describeParity } from '../expectParity'
import { describeRhythm } from '../rhythm'
import { cases } from './cases'

describeParity(import.meta.filename, cases)

const lede = 'Volunteers cleared four miles of the river path this spring.'

// The visual gaps between the parts [D74, D100], which the email restates without text-box trims.
describeRhythm(import.meta.filename, {
  'editorial-on-paper': { texts: ['From the field', 'Spring on the river', lede, 'All stories'], x: true },
  'editorial-on-night': { texts: ['From the field', 'Spring on the river', lede, 'All stories'], x: true },
  'editorial-on-forest': { texts: ['From the field', 'Spring on the river', lede, 'All stories'], x: true },
  'module-on-paper': { texts: ['Upcoming', 'Bird walk at Heron Bend', lede], x: true },
  // The kicker's row is the trail's; the web's trail shifts the kicker across, so only the heading and lede are compared across.
  'trailed-on-paper': { texts: ['Field notes', 'What the river taught us', lede] },
  'trailed-on-tide': { texts: ['What the river taught us', lede], x: true },
  'scene-on-paper': { texts: ['Walk the new trail with us', lede, 'Save a Spot'], x: true },
  'scene-on-forest': { texts: ['Walk the new trail with us', lede, 'Save a Spot'], x: true },
  'technical-on-paper': { texts: ['03', 'Finances', 'Where each gift went'], x: true },
})
