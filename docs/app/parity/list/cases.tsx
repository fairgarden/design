import * as React from 'react'
import { List } from '@fairgarden/design/email/list'
import mdx from '@fairgarden/design/utils/docs/mdx.module.css'
import typeStyles from '@fairgarden/design/utils/type.module.css'
import type { ParityCases } from '../parity'

const items = ['Water and a snack', 'Boots you don’t mind muddy', 'Gloves, if you have them']

// The web's prose list (the MDX map's `list`), bullets and numbers, on paper and night.
export const cases: ParityCases = {}
for (const ground of ['paper', 'night'] as const) {
  for (const kind of ['bullet', 'number'] as const) {
    const Element = kind === 'number' ? 'ol' : 'ul'
    cases[`${kind}-on-${ground}`] = {
      ground,
      web: () => (
        <Element className={mdx.list} style={{ margin: 0 }} data-testid="list">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </Element>
      ),
      email: () => (
        <div data-testid="list">
          <List kind={kind}>{items}</List>
        </div>
      ),
      targets: [
        { web: { text: items[0] }, email: { text: items[0] }, checks: ['paint', 'type'] },
        { web: { text: items[2] }, email: { text: items[2] }, checks: ['paint', 'type'] },
        { web: { testId: 'list' }, email: { testId: 'list' }, checks: ['box'] },
      ],
    }
  }
}
// The body-ui list the templates use, beside the web's type role.
cases['body-ui'] = {
  web: () => (
    <ul className={`${mdx.list} ${typeStyles.typeBodyUi}`} style={{ margin: 0 }} data-testid="list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  ),
  email: () => (
    <div data-testid="list">
      <List type="bodyUi">{items}</List>
    </div>
  ),
  targets: [
    { web: { text: items[1] }, email: { text: items[1] }, checks: ['paint', 'type'] },
    { web: { testId: 'list' }, email: { testId: 'list' }, checks: ['box'] },
  ],
}
