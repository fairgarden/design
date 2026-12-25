'use client'

import * as React from 'react'
import type { ContentFrameProps } from '@fairgarden/docs/CodeHighlighter/types'
import {
  DemoFrame as DesignDemoFrame,
  type DemoOptions,
} from '@fairgarden/design/content/demo/DemoFrame'
import { EmailPreview } from './EmailPreview'
import { framedPreview, previewRoute, type DemoFrameOption } from './FramedPreview'
import styles from './demo.module.css'

export type SiteDemoOptions = DemoOptions & {
  /** A page-frame demo: see `DemoFrameOption`. */
  frame?: DemoFrameOption
  /**
   * Where the demo at the top of a page stands, so its code needs no layout
   * of its own: in a `block` as wide as the preview, or in a `narrow` one
   * (--size-sm), as for a form. Its parts stand apart as in a page. Without
   * it they are in a row.
   */
  stage?: 'block' | 'narrow'
  /**
   * An email demo: its component is an Email, rendered to HTML by its
   * preview route (`app/preview/<docs path>/demos/<name>/route.tsx`) and
   * shown in a frame (EmailPreview) instead of on the page.
   */
  email?: boolean
}

/** The preview renderer for an email demo: its route in an EmailPreview. */
function emailPreview(url: string | undefined, name: string | undefined) {
  const route = previewRoute(url)
  if (route == null) return undefined
  const preview = <EmailPreview route={route} name={name} />
  return function renderEmailPreview() {
    return preview
  }
}

/** The preview renderer for a demo with a `stage`: the component in a block. */
function stagedPreview(stage: SiteDemoOptions['stage']) {
  if (stage == null) return undefined
  return function renderStagedPreview(component: React.ReactNode) {
    return <div className={stage === 'narrow' ? styles.stageNarrow : styles.stage}>{component}</div>
  }
}

/**
 * The site's demo frame: the design system's DemoFrame. A `frame` demo
 * renders its preview route in a frame, an `email` demo its email route and
 * a `stage` demo its component in a block, passed in as `renderPreview`; the
 * engine renders this once, so the frame's page loads once. It carries
 * `demo`, the class the browser tests find a demo by, as in
 * @fairgarden/docs.
 */
export function DemoFrame(props: ContentFrameProps<SiteDemoOptions>) {
  const { frame, email, stage, ...frameProps } = props
  return (
    <DesignDemoFrame
      {...frameProps}
      className="demo"
      renderPreview={email ? emailPreview(props.url, props.name) : (framedPreview(frame, props.url, props.name) ?? stagedPreview(stage))}
    />
  )
}

/** The email demos' frame (createEmailDemo): DemoFrame with the email preview, and the phone-width toggle, always: every email has a narrow layout below 480 px. */
export function EmailDemoFrame(props: ContentFrameProps<SiteDemoOptions>) {
  return <DemoFrame {...props} email phone />
}
