'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { TextSelectionContext, useTextRange } from '../../content/annotated-text/context'
import type { TextRange } from '../../content/annotated-text/ranges'
import { useDockedFoot } from '../../utils/dockedFoot'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { say, type Words } from '../../utils/words'
import { Toolbar, ToolbarButton, type ToolbarButtonProps } from '../toolbar'
import styles from './text-toolbar.module.css'

/*
 * Text Toolbar (§9.20) [D280]: what can be done with the words somebody has
 * selected in an Annotated Text (§12.30). Today that is to comment on them;
 * its row is a `format` Toolbar (§9.11), so bold and underline have a place
 * beside it.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: text-toolbar.module.css; CVA function `textToolbar`.
 * - Axes: `active` (whether there is anything to act on); `primary`,
 *   `secondary` → scales module classes. Defaults: active false; color axes:
 *   none.
 * - Color fallback: inherits the scope.
 * - States: at rest, from --md-n-above, the row stands at the top of the text
 *   with its buttons off, so nothing moves when words are selected; below, the
 *   hint alone. `active`: from --md-n-above the same row sticks to the
 *   window's top, the page's one top bar [D89] (the App Layout's strip of
 *   contents gives way to it); below, a bar at the window's foot, clear of the
 *   phone's own menu and handles, which are at the words. It enters by the
 *   Toast's clip reveal [D91].
 * - Parts: base (the row, or on a phone what stands in the page), bar (the
 *   tools, and on a phone the status), tools (the Toolbar), said (beside
 *   them on a wide window: hint and status in one place, so that the row is
 *   as tall as the taller of them and stays so), hint, status (seen) and
 *   announcer (heard), end (what is for all of the text, on a wide window),
 *   noScript.
 * - Scope: none. Container: none; page frame, on the viewport media.
 */
export const textToolbar = cva(styles.base, {
  variants: {
    active: { true: styles.active },
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
  defaultVariants: {
    active: false,
  },
})

type Variants = VariantProps<typeof textToolbar>

/** Whether the toolbar has anything to act on, for the buttons in it. */
const ActiveContext = React.createContext(false)

/** Props for TextToolbar: `div` props, its words, its tools, and the color axes. */
export type TextToolbarProps = Omit<React.ComponentPropsWithRef<'div'>, 'children'> & {
  /** The toolbar's name: "Selected words". */
  label: string
  /** Said while nothing is selected: "Select words to comment on them." */
  hint: React.ReactNode
  /**
   * Said once something is, in the hint's place, and read out: "You can
   * comment on what you selected." From a function given the range, it can
   * say that this is too much. **The range can be `null`, and is as the page
   * is first drawn**: with nothing selected yet the words are asked for all
   * the same, to keep room for them. So it is for an editor's own selection.
   */
  status: Words<[range: TextRange | null]>
  /**
   * Said in the toolbar's place where scripting is off, and nobody's
   * selection could be heard of: the other way to do the same.
   */
  noScript?: React.ReactNode
  /**
   * What can be done: TextToolbarButtons, in ToolbarGroups with
   * ToolbarSeparators between them once there are several; and controls of
   * your own in a ToolbarItem, which have the words from `useTextRange`.
   */
  children?: React.ReactNode
  /**
   * At the other end of the row, from --md-n-above: a control for all of the
   * text and not for selected words, such as a MarginNotesToggle. It is no
   * part of the toolbar, and never off for want of a selection.
   */
  end?: React.ReactNode
  /**
   * Whether there is anything to act on. Default: whether words are selected
   * in the AnnotatedText around it. An editor, which has a selection of its
   * own, says so here: all the toolbar has to know of it.
   */
  active?: boolean
  /** Primary Radix scale. Never defaulted. */
  primary?: Variants['primary']
  /** Secondary Radix scale. Never defaulted. */
  secondary?: Variants['secondary']
}

/** A press here leaves the words selected; a button still has its click. */
const keepSelection = (event: React.MouseEvent) => event.preventDefault()

/**
 * The toolbar for selected words, first in the AnnotatedText it acts
 * on. On a wide window it stands at the top of the text, its buttons off
 * until words are selected, and then stays at the window's top as the text
 * scrolls. On a phone it comes to the window's foot once words are selected.
 * Alt+F10 goes to it from the text, and Escape back.
 */
export function TextToolbar(props: TextToolbarProps) {
  const { label, hint, status, noScript, children, end, active: activeProp, primary, secondary, className, ...rest } = props
  const scope = useScopeAttributes()
  const selection = React.useContext(TextSelectionContext)
  const range = selection?.range ?? null
  const active = activeProp ?? range !== null
  const id = React.useId()
  const [hintId, statusId] = [`${id}hint`, `${id}status`]
  const said = say(status, range)
  const bar = React.useRef<HTMLDivElement | null>(null)
  useDockedFoot(bar, 'bar', active)

  return (
    <>
      <div
        {...rest}
        {...scope}
        data-fgd-text-toolbar={active ? 'active' : 'rest'}
        className={textToolbar({ active, primary, secondary, className })}
      >
        {/* There before it has anything to say, or a screen reader would not hear it come. */}
        <p id={statusId} role="status" className={styles.announcer}>
          {active ? said : null}
        </p>
        <div
          ref={(node) => {
            bar.current = node
            if (selection) selection.toolbar.current = node
          }}
          className={styles.bar}
          onMouseDown={keepSelection}
          onKeyDown={(event) => {
            // An editor's own Escape is its own.
            if (!selection || event.key !== 'Escape' || event.defaultPrevented) return
            // Answered here: a panel that is open stays so.
            event.preventDefault()
            selection.goBack()
          }}
        >
          <ActiveContext.Provider value={active}>
            <Toolbar
              kind="format"
              aria-label={label}
              aria-describedby={active ? statusId : hintId}
              aria-keyshortcuts={selection ? 'Alt+F10' : undefined}
              className={styles.tools}
            >
              {children}
            </Toolbar>
          </ActiveContext.Provider>
          <p aria-hidden="true" className={styles.status}>
            {active ? said : null}
          </p>
        </div>
        <div className={styles.said} onMouseDown={active ? keepSelection : undefined}>
          <p id={hintId} className={styles.hint}>
            {hint}
          </p>
          <p aria-hidden="true" className={styles.status}>
            {said}
          </p>
        </div>
        {end != null ? <div className={styles.end}>{end}</div> : null}
      </div>
      {noScript != null ? <p className={styles.noScript}>{noScript}</p> : null}
    </>
  )
}

/** Props for TextToolbarButton: ToolbarButton's, with what it does given the words. */
export type TextToolbarButtonProps = Omit<ToolbarButtonProps, 'disabled'> & {
  /**
   * What a press does with the words selected. They are the ones that were
   * there as the press began; `null` for an editor's own selection, which it
   * asks itself.
   */
  onAction?: (range: TextRange | null) => void
  /** Whether it is off for these words, though some are selected. It is off by itself while none are. */
  disabled?: boolean | ((range: TextRange | null) => boolean)
}

/**
 * Something to do with selected words: a ToolbarButton that is off
 * while there are none. `variant` is `outline`, so its label stays beside its
 * icon on a phone; give an icon-only one a `text`.
 */
export function TextToolbarButton(props: TextToolbarButtonProps) {
  const { onAction, disabled, onClick, variant, ...rest } = props
  const active = React.useContext(ActiveContext)
  const range = useTextRange()
  const off = !active || (typeof disabled === 'function' ? disabled(range) : disabled === true)
  return (
    <ToolbarButton
      {...(rest as ToolbarButtonProps)}
      variant={(variant ?? (rest.iconOnly ? 'text' : 'outline')) as ToolbarButtonProps['variant']}
      disabled={off}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) onAction?.(range)
      }}
    />
  )
}
