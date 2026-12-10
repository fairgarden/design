import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { SectionHeader } from '@fairgarden/design/page/section-header'
import { Button as EmailButton } from '@fairgarden/design/email/button'
import { SectionHeader as EmailSectionHeader } from '@fairgarden/design/email/section-header'
import type { ParityCases } from '../parity'
import { grounds } from '../grounds'

export const cases: ParityCases = {}

const lede = 'Volunteers cleared four miles of the river path this spring.'
const seeAll = { href: 'https://example.org/stories', label: 'All stories' }

// The editorial opener, eyebrow to "See all", on every ground and field.
for (const { id, ground, field } of grounds) {
  cases[`editorial-on-${id}`] = {
    ground,
    field,
    web: () => <SectionHeader eyebrow="From the field" heading="Spring on the river" lede={lede} seeAll={seeAll} />,
    email: () => <EmailSectionHeader eyebrow="From the field" heading="Spring on the river" lede={lede} seeAll={seeAll} />,
    targets: [
      { web: { text: 'From the field' }, email: { text: 'From the field' }, checks: ['paint', 'type'] },
      { web: { role: 'heading', name: 'Spring on the river' }, email: { role: 'heading', name: 'Spring on the river' }, checks: ['paint', 'type'] },
      { web: { text: lede }, email: { text: lede }, checks: ['paint', 'type'] },
      { web: { role: 'link', name: 'All stories' }, email: { role: 'link', name: 'All stories' }, checks: ['paint', 'type', 'decoration', 'box', 'text', 'hover'] },
    ],
  }
}

// The module level: the item head in --primary12.
for (const ground of ['paper', 'night'] as const) {
  cases[`module-on-${ground}`] = {
    ground,
    web: () => <SectionHeader level="module" eyebrow="Upcoming" heading="Bird walk at Heron Bend" lede={lede} />,
    email: () => <EmailSectionHeader level="module" eyebrow="Upcoming" heading="Bird walk at Heron Bend" lede={lede} />,
    targets: [
      { web: { text: 'Upcoming' }, email: { text: 'Upcoming' }, checks: ['paint', 'type'] },
      { web: { role: 'heading', name: 'Bird walk at Heron Bend' }, email: { role: 'heading', name: 'Bird walk at Heron Bend' }, checks: ['paint', 'type'] },
      { web: { text: lede }, email: { text: lede }, checks: ['paint', 'type'] },
    ],
  }
}

// The trail kicker (its trail is web-only) and the scene opener with its pill.
for (const { id, ground, field } of grounds.filter(({ id }) => ['paper', 'tide', 'night', 'forest', 'leaf'].includes(id))) {
  cases[`trailed-on-${id}`] = {
    ground,
    field,
    web: () => <SectionHeader kind="trailed" kicker="Field notes" heading="What the river taught us" lede={lede} />,
    email: () => <EmailSectionHeader kind="trailed" kicker="Field notes" heading="What the river taught us" lede={lede} />,
    targets: [
      { web: { text: 'Field notes' }, email: { text: 'Field notes' }, checks: ['paint', 'type'] },
      { web: { role: 'heading', name: 'What the river taught us' }, email: { role: 'heading', name: 'What the river taught us' }, checks: ['paint', 'type'] },
    ],
  }
  cases[`scene-on-${id}`] = {
    ground,
    field,
    web: () => (
      <SectionHeader kind="scene" heading="Walk the new trail with us" lede={lede}>
        {/* A navigating Button, as every email button is: an action button doesn't print. */}
        <Button variant="solid" render={<a href="https://example.org/walk" />} nativeButton={false}>
          Save a Spot
        </Button>
      </SectionHeader>
    ),
    email: () => (
      <EmailSectionHeader kind="scene" heading="Walk the new trail with us" lede={lede}>
        <EmailButton href="https://example.org/walk" variant="solid">
          Save a Spot
        </EmailButton>
      </EmailSectionHeader>
    ),
    targets: [
      { web: { role: 'heading', name: 'Walk the new trail with us' }, email: { role: 'heading', name: 'Walk the new trail with us' }, checks: ['paint', 'type'] },
      { web: { text: lede }, email: { text: lede }, checks: ['paint', 'type'] },
      { web: { role: 'link', name: 'Save a Spot' }, email: { role: 'link', name: 'Save a Spot' }, checks: ['paint', 'box', 'hover'] },
    ],
  }
}

// The technical opener: the mono number and the caps label with its colon.
for (const ground of ['paper', 'night'] as const) {
  cases[`technical-on-${ground}`] = {
    ground,
    web: () => <SectionHeader kind="technical" number="03" eyebrow="Finances" heading="Where each gift went" />,
    email: () => <EmailSectionHeader kind="technical" number="03" eyebrow="Finances" heading="Where each gift went" />,
    targets: [
      { web: { text: '03' }, email: { text: '03' }, checks: ['paint', 'type'] },
      { web: { text: 'Finances' }, email: { text: 'Finances:' }, checks: ['paint', 'type'] },
      { web: { role: 'heading', name: 'Where each gift went' }, email: { role: 'heading', name: 'Where each gift went' }, checks: ['paint', 'type'] },
    ],
  }
}
