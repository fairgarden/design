'use client'

import * as React from 'react'
import type { ContentFrameProps } from '@fairgarden/docs/CodeHighlighter/types'
import {
  DemoFrame as DesignDemoFrame,
  type DemoOptions,
} from '@fairgarden/design/content/demo/DemoFrame'
import { framedPreview, type DemoFrameOption } from './FramedPreview'

export type SiteDemoOptions = DemoOptions & {
  /** A page-frame demo: see `DemoFrameOption`. */
  frame?: DemoFrameOption
}

/**
 * The site's demo frame: the design system's DemoFrame. A `frame` demo
 * renders its preview route in a frame, passed in as `renderPreview`; the
 * engine renders this once, so the frame's page loads once. It carries
 * `demo`, the class the browser tests find a demo by, as in
 * @fairgarden/docs.
 */
export function DemoFrame(props: ContentFrameProps<SiteDemoOptions>) {
  const { frame, ...frameProps } = props
  return (
    <DesignDemoFrame
      {...frameProps}
      className="demo"
      renderPreview={framedPreview(frame, props.url, props.name)}
    />
  )
}
