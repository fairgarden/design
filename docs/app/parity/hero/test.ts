import { describeParity } from '../expectParity'
import { describeRhythm, type Rhythm } from '../rhythm'
import { cases } from './cases'
import { action, caption, eyebrow, lede, title, twin } from './content'

describeParity(import.meta.filename, cases)

// The visual gaps between the parts [D74]: wayfinding → 24 → title → 32 → lede → 24 → actions → 32 → photo → 8 → caption,
// which the email restates without text-box trims; across, the start edge, or the centre in the media hero.
const rhythm: Rhythm = {
  editorial: { texts: [eyebrow, title, lede, action, twin], x: true },
  'editorial-lede': { texts: [eyebrow, title, lede], x: true },
  'editorial-one': { texts: [title, lede, action], x: true },
  transactional: { texts: [eyebrow, title, lede, action], x: true },
  media: { texts: [eyebrow, title, lede, action, twin, caption], x: true },
  'media-plain': { texts: [title, lede] },
  split: { texts: [eyebrow, title, lede, action, twin, caption], x: true },
  'split-lede': { texts: [eyebrow, title, lede, caption], x: true },
  'editorial-on-night': { texts: [eyebrow, title, lede, action, twin], x: true },
  'media-on-tide': { texts: [eyebrow, title, lede, action, twin, caption], x: true },
}
describeRhythm(import.meta.filename, rhythm)
