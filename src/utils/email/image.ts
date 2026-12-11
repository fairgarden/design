/*
 * Images with images off. Many clients load no image until the reader
 * allows it (Outlook, Thunderbird by default) and show its alt text in its
 * place, set in the img element's own font and color: so every email `Img`
 * keeps its `width` and `height` attributes (its box holds the layout) and
 * sets its alt text as a caption reads.
 */
import type * as React from 'react'

import type { Read } from './scope'
import { typeStyle } from './type'

/** An image's alt text where the image is blocked: `type-caption` in `--role-muted`, as a figure's caption reads. */
export function altText(read: Read): React.CSSProperties {
  return { ...typeStyle('caption', read, true), color: read('--role-muted') }
}
