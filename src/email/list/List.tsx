import * as React from 'react'

import { emailScope, expandItems } from '../../utils/email/expand'
import { resolve, type Read } from '../../utils/email/scope'
import { px, sizePx } from '../../utils/email/tokens'
import { typeNarrow, typeStyle } from '../../utils/email/type'

/** Props for List: its markers, its type role, and its items. */
export interface ListProps {
  /** `bullet` (default) or `number`. */
  kind?: 'bullet' | 'number'
  /** The items' type role: `body` (default), as the web's prose lists, or `bodyUi`. */
  type?: 'body' | 'bodyUi'
  /** One child per item: a string, or the content of an item (a Text's inline content, a Link); a fragment with words in it is one item. */
  children?: React.ReactNode
}

/**
 * A bulleted or numbered list (email only), set as the web's prose lists
 * (the MDX map's `list`): the type role in `--primary12`, a `--size-px-5`
 * indent, items `--size-px-1` apart.
 */
export function List(props: ListProps) {
  const { kind = 'bullet', type = 'body', children } = props
  const scope = emailScope(props)
  const items = expandItems(children, scope, { inline: true })
  const { light, dark, print } = resolve(scope)
  const paint = (read: Read): React.CSSProperties => ({ ...typeStyle(type, read), color: read('--primary12') })
  const className = scope.styles.add({ light: paint(light), dark: paint(dark), narrow: typeNarrow(type, light), print: paint(print) })
  const Element = kind === 'number' ? 'ol' : 'ul'
  if (items.length === 0) return null

  return (
    // The indent is a margin, which Outlook on Windows reads where it drops a list's padding; the markers hang in it.
    <Element className={className} style={{ ...paint(light), margin: `0 0 0 ${px(sizePx[5])}`, padding: 0 }}>
      {items.map((item, index) => (
        <li key={index} style={{ margin: 0, padding: 0, marginTop: index > 0 ? px(sizePx[1]) : 0 }}>
          {item}
        </li>
      ))}
    </Element>
  )
}
