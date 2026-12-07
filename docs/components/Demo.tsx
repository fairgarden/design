'use client'

import * as React from 'react'
import type { ContentLoadingProps, ContentProps } from '@fairgarden/docs/CodeHighlighter/types'
import { Demo as DesignDemo } from '@fairgarden/design/content/demo/Demo'
import type { DemoOptions } from '@fairgarden/design/content/demo/DemoContent'
import { framedPreview, type DemoFrameOption } from './FramedPreview'

export type SiteDemoOptions = DemoOptions & {
  /** A page-frame demo: see `DemoFrameOption`. */
  frame?: DemoFrameOption
}

export type SiteDemoProps = ContentProps<SiteDemoOptions> | ContentLoadingProps<SiteDemoOptions>

/**
 * The site's demo, as both the content and its loading state: the design
 * system's Demo, with a `frame` demo's preview route in a frame as its
 * `renderPreview`. Once its code loads it carries `demo`, the class the
 * browser tests wait for and find the loaded demo by, as in @fairgarden/docs.
 */
export function Demo(props: SiteDemoProps) {
  const { frame, ...demoProps } = props
  return (
    <DesignDemo
      {...demoProps}
      className={(state) => (state.loading ? undefined : 'demo')}
      renderPreview={framedPreview(frame, props.url, props.name)}
    />
  )
}
