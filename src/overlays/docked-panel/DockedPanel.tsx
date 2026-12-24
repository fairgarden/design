'use client'

import * as React from 'react'
import { createPortal } from 'react-dom'
import { cva, type VariantProps } from 'class-variance-authority'

import { Button } from '../../actions/button'
import { useMergedRef } from '../../utils/assignRef'
import { cx } from '../../utils/className'
import { useDockedFoot } from '../../utils/dockedFoot'
import { PanelPlaceContext } from '../../utils/frame'
import { overlayActionClassName, overlayAttributes, overlayScales, OverlayScope } from '../../utils/overlay'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect'
import { liftOverKeyboard, showField } from './keyboard'
import styles from './docked-panel.module.css'

/*
 * Docked Panel (§10.27) [D281]: something beside the page that leaves the
 * page in use, such as what people said of the words they pressed. At the
 * window's foot, where toasts are; from --fgd-panel-beside-n-above at its
 * end side, in the App Layout's last column.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: docked-panel.module.css; CVA function `dockedPanel`.
 * - Axes: `placed` (in the App Layout's place, not docked by itself);
 *   `primary`, `secondary` → scales module classes on its scope.
 * - Defaults: none; color axes: the `white` preset's defaults.
 * - States: it enters by a clip reveal from its edge, as the Toast [D91,
 *   D205], and goes at once.
 * - Parts: base (an `aside`, named by its title), header, title, close, body
 *   (scrolls), actions (stay in reach).
 * - Scope: a nested `white` scope (`page` scheme, no data-theme), as every
 *   overlay [D139], with a --border-size-2 --primary12 rule on its content
 *   side [D23].
 * - Container: none; page frame, on the viewport media.
 *
 * Not a Base UI Dialog: one that isn't modal keeps guards round itself that
 * Tab stops at, and is no landmark. This is in the page's own order, after
 * what it is beside.
 */
export const dockedPanel = cva(styles.base, {
  variants: {
    placed: { true: styles.placed },
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type Variants = VariantProps<typeof dockedPanel>

/** Where focus goes in a panel as it opens. */
export type DockedPanelFocus = 'panel' | 'field'

/** Props for DockedPanel: `aside` props, whether it is open, its words, what it holds and where focus goes. */
export type DockedPanelProps = Omit<React.ComponentPropsWithRef<'aside'>, 'title'> & {
  open: boolean
  /**
   * Called with `false` as somebody closes it, by the X or by Escape. A press
   * beside it never does, nor does Escape over words begun in a box that
   * would be lost with it: a comment's `keepAs` keeps them.
   */
  onOpenChange: (open: boolean) => void
  /** Its name, over it: "Comments". */
  title: React.ReactNode
  /** The title's level. Default 2. */
  headingLevel?: 2 | 3 | 4
  /** The X's name: "Close". */
  closeLabel: React.ReactNode
  /** What it holds. It scrolls when it is long. */
  children?: React.ReactNode
  /** Under that, and in reach however far it has scrolled: Buttons. */
  actions?: React.ReactNode
  /**
   * What it is about, when that changes while it is open: another thread's
   * id. It then starts over: at its top, with focus in it again.
   */
  about?: string
  /**
   * Where focus goes as it opens: `panel` (default), itself, to read what it
   * says; `field`, the first text box in it, for somebody who asked to write.
   */
  initialFocus?: DockedPanelFocus
  /**
   * Where focus goes back to once it closes, if focus was in it. Default:
   * what had it before. Name the control beside the words it was about, for
   * whoever came by pressing those.
   */
  finalFocus?: () => HTMLElement | null | undefined
  /** Primary Radix scale inside the panel's `white` scope. Omitted, that preset's default [D133]. */
  primary?: Variants['primary']
  /** Secondary Radix scale inside the panel. Omitted, the preset's default. */
  secondary?: Variants['secondary']
}

const neverChanges = () => () => {}

/**
 * A panel docked to the window's edge that is not modal (§10.27): the page
 * beside it can be read, scrolled and pressed while it is open. In an
 * AppLayout it takes the last column from 1280 px, over a document's
 * contents; below that, and on a phone, it is at the foot of the window, and
 * a toast stands on it. It is there only while it is open, and only in the
 * browser: lead to the same thing by a link for whoever has no JavaScript.
 */
export function DockedPanel(props: DockedPanelProps) {
  const { open, ...rest } = props
  const place = React.useContext(PanelPlaceContext)
  const inBrowser = React.useSyncExternalStore(neverChanges, () => true, () => false)
  if (!open || !inBrowser) return null
  const target = place === undefined ? document.body : place
  return target ? createPortal(<Panel {...rest} placed={place !== undefined} />, target) : null
}

/** A box people write words in. */
const TEXT_BOX = 'textarea, input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="url"], input[type="tel"], [contenteditable="true"]'

/** The boxes somebody has written in: one the app holds the value of has the same `defaultValue`, and says nothing else of it. */
const writtenIn = new WeakSet<Element>()

/**
 * Whether somebody would lose words with a panel: begun in it, or sent and
 * given back as wrong, and not kept by what holds the box.
 */
function losesWords(panel: HTMLElement) {
  return [...panel.querySelectorAll<HTMLElement>(TEXT_BOX)].some((box) => {
    if (box.hasAttribute('data-fgd-kept')) return false
    if (!('value' in box)) return (box.textContent ?? '').trim() !== ''
    const { value, defaultValue } = box as HTMLTextAreaElement
    return value.trim() !== '' && (value !== defaultValue || writtenIn.has(box) || box.matches('[aria-invalid="true"], [data-invalid]'))
  })
}

/** The panels that are open, the last one opened last; and the keys one of them has answered. One Escape closes one. */
const openPanels: HTMLElement[] = []
const answered = new WeakSet<Event>()

type PanelProps = Omit<DockedPanelProps, 'open'> & { placed: boolean }

function Panel(props: PanelProps) {
  const {
    placed,
    onOpenChange,
    title,
    headingLevel = 2,
    closeLabel,
    children,
    actions,
    about,
    initialFocus = 'panel',
    finalFocus,
    primary,
    secondary,
    className,
    ref,
    ...rest
  } = props
  const panel = React.useRef<HTMLElement | null>(null)
  const setPanel = useMergedRef<HTMLElement>(ref, panel)
  const body = React.useRef<HTMLDivElement | null>(null)
  const titleId = React.useId()
  const Heading = `h${headingLevel}` as const
  const scales = overlayScales(primary, secondary)

  useDockedFoot(panel, 'panel', true)

  const latest = React.useRef({ onOpenChange, finalFocus, initialFocus })
  useIsoLayoutEffect(() => {
    latest.current = { onOpenChange, finalFocus, initialFocus }
  })

  // Back where they were, once it is gone: only somebody who was in it.
  const opener = React.useRef<Element | null>(null)
  const closing = React.useRef<{ off: boolean } | null>(null)
  useIsoLayoutEffect(() => {
    const node = panel.current!
    const page = node.ownerDocument
    // Drawn again at once, it has not closed.
    if (closing.current) closing.current.off = true
    else opener.current = page.activeElement
    return () => {
      const back = { off: false }
      closing.current = back
      if (!node.contains(page.activeElement)) return
      // After the page is as it will be without it.
      queueMicrotask(() => {
        if (back.off) return
        const to = latest.current.finalFocus?.() ?? opener.current
        if (to instanceof HTMLElement && to.isConnected) to.focus({ preventScroll: true })
      })
    }
  }, [])

  // Into it as it opens, and again for something else.
  useIsoLayoutEffect(() => {
    const node = panel.current!
    body.current!.scrollTop = 0
    const field = latest.current.initialFocus === 'field' ? body.current!.querySelector<HTMLElement>(TEXT_BOX) : null
    ;(field ?? node).focus({ preventScroll: true })
    if (field) showField(node, field)
  }, [about])

  React.useEffect(() => {
    const node = panel.current!
    const written = (event: Event) => {
      if (event.target instanceof Element) writtenIn.add(event.target)
    }
    // Posted, or started again: what is in its boxes then is the app's. After whoever keeps it as it is has said so.
    const restarted = (event: Event) => {
      if (event.defaultPrevented || !(event.target instanceof HTMLFormElement)) return
      for (const box of event.target.elements) writtenIn.delete(box)
    }
    node.addEventListener('input', written)
    node.addEventListener('reset', restarted)
    return () => {
      node.removeEventListener('input', written)
      node.removeEventListener('reset', restarted)
    }
  }, [])

  React.useEffect(() => {
    const node = panel.current!
    openPanels.push(node)
    const escaped = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing || answered.has(event)) return
      // The one they are in; else the last that opened.
      if ((openPanels.find((one) => one.contains(one.ownerDocument.activeElement)) ?? openPanels.at(-1)) !== node) return
      const from = event.target instanceof Element ? event.target : null
      // Answered already. A button that is off and can still be focused (Base UI) says that of every key, and answers none.
      if (event.defaultPrevented && !from?.closest('[aria-disabled="true"]')) return
      // In a field of the page's own it is that field's.
      if (from && !node.contains(from) && from.closest(TEXT_BOX)) return
      // Not over words somebody would lose.
      if (losesWords(node)) return
      answered.add(event)
      event.preventDefault()
      latest.current.onOpenChange(false)
    }
    // On the window, after the page: a menu or a dialog that is open has it first, and lets it go no further.
    window.addEventListener('keydown', escaped)
    return () => {
      openPanels.splice(openPanels.indexOf(node), 1)
      window.removeEventListener('keydown', escaped)
    }
  }, [])

  // Kept in it when what had it goes, such as the button that settled one of its threads, whoever took it away.
  React.useEffect(() => holdFocus(panel.current!), [])

  React.useEffect(() => liftOverKeyboard(panel.current!), [])

  return (
    <aside
      {...rest}
      {...overlayAttributes}
      ref={setPanel}
      aria-labelledby={titleId}
      tabIndex={-1}
      className={dockedPanel({ placed, ...scales, className: cx(overlayActionClassName, className) })}
    >
      <OverlayScope>
        <div className={styles.header}>
          <Heading id={titleId} className={styles.title}>
            {title}
          </Heading>
          <Button iconOnly icon="close" variant="text" size="sm" className={styles.close} onClick={() => onOpenChange(false)}>
            {closeLabel}
          </Button>
        </div>
        <div ref={body} className={styles.body}>
          {children}
        </div>
        {actions != null ? <div className={styles.actions}>{actions}</div> : null}
      </OverlayScope>
    </aside>
  )
}

/** Brings focus back to a panel once the element that had it is gone from the page, and nothing else has taken it. Gives back what ends it. */
function holdFocus(panel: HTMLElement): () => void {
  const page = panel.ownerDocument
  let had: Element | null = panel.contains(page.activeElement) ? page.activeElement : null
  const got = (event: FocusEvent) => {
    had = event.target as Element
  }
  const lost = () => {
    // Asked once the page is as it will be: one that is still there was left, by a press beside the panel or for something else.
    const left = had
    queueMicrotask(() => {
      if (had === left && left?.isConnected) had = null
    })
  }
  const changed = new MutationObserver(() => {
    if (had === null || had.isConnected) return
    had = null
    if (page.activeElement === null || page.activeElement === page.body) panel.focus({ preventScroll: true })
  })
  panel.addEventListener('focusin', got)
  panel.addEventListener('focusout', lost)
  changed.observe(panel, { childList: true, subtree: true })
  return () => {
    panel.removeEventListener('focusin', got)
    panel.removeEventListener('focusout', lost)
    changed.disconnect()
  }
}
