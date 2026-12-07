'use client'

import * as React from 'react'
import type { ContentLoadingProps } from '@fairgarden/docs/CodeHighlighter/types'
import { DemoLoading as DesignDemoLoading } from '@fairgarden/design/content/demo/DemoLoading'
import type { SiteDemoOptions } from './DemoContent'
import { framedPreview } from './FramedPreview'

/**
 * The site's demo loading state: the design system's DemoLoading, with the
 * page frame. It hosts the loaded demo (the factories' `hostContent`), so it
 * stays mounted: a framed demo shows a stand-in the frame's size until the
 * demo loads, then the frame, which loads its page once. Once loaded it
 * carries `demo`, the class the browser tests wait for and find the loaded
 * demo by, as in @fairgarden/docs.
 */
export function DemoLoading(props: ContentLoadingProps<SiteDemoOptions>) {
  const { frame, ...fallback } = props
  const framed = framedPreview(frame, props.url, props.name)
  const standIn = framedPreview(frame, props.url, props.name, { placeholder: true })
  return (
    <DesignDemoLoading
      {...fallback}
      className={(state) => (state.loading ? undefined : 'demo')}
      renderPreview={
        framed && standIn ? (component, state) => (state.loading ? standIn() : framed()) : undefined
      }
    />
  )
}
