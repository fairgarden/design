'use client'

import * as React from 'react'
import { Link } from '@fairgarden/design/actions/link'
import styles from './demo.module.css'

/*
 * The site's email preview in the design system's Demo, for the demo frame
 * (DemoFrame): an iframe of the demo's email route, the HTML React Email
 * renders from the demo (`app/preview/<docs path>/demos/<name>/route.tsx`).
 * The frame is the email's viewport, so its narrow layout shows below
 * 600 px, and it takes the docs page's color scheme: an iframe's
 * `prefers-color-scheme` follows its own `color-scheme`, which it inherits
 * from the page's mode.
 */

/** The frame: the email route, as tall as the email (same origin, so its document is measured directly). */
function EmailFrame({ src, title }: { src: string; title: string }) {
  const frameRef = React.useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = React.useState<number>()

  const measure = React.useCallback(() => {
    const document = frameRef.current?.contentDocument
    if (document?.body == null) return
    setHeight(Math.ceil(document.documentElement.getBoundingClientRect().height))
  }, [])

  React.useEffect(() => {
    const frame = frameRef.current
    if (frame == null) return undefined
    let observer: ResizeObserver | undefined
    const attach = () => {
      const document = frame.contentDocument
      if (document?.body == null) return
      measure()
      observer?.disconnect()
      observer = new ResizeObserver(measure)
      observer.observe(document.documentElement)
      document.fonts?.ready.then(measure)
    }
    // A frame that loaded before hydration has its document already.
    if (frame.contentDocument?.readyState === 'complete') attach()
    frame.addEventListener('load', attach)
    return () => {
      frame.removeEventListener('load', attach)
      observer?.disconnect()
    }
  }, [measure])

  return (
    <iframe
      ref={frameRef}
      src={src}
      title={title}
      className={styles.frame}
      data-ready={height != null ? '' : undefined}
      style={height != null ? ({ '--frame-block-size': `${height}px` } as React.CSSProperties) : undefined}
    />
  )
}

/** The email preview: the frame, edge to edge in the demo's preview, with an "Open Email" link to the route. */
export function EmailPreview({ route, name }: { route: string; name: string | undefined }) {
  return (
    <div className={styles.framed}>
      <EmailFrame src={route} title={`${name ?? 'Email'}: rendered email`} />
      <div className={styles.frameFoot}>
        <Link kind="standalone" href={route}>
          Open Email
        </Link>
      </div>
    </div>
  )
}
