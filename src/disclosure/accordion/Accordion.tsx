'use client'

import * as React from 'react'
import { Accordion as BaseAccordion } from '@base-ui/react/accordion'
import { mergeProps } from '@base-ui/react/merge-props'
import { cva, type VariantProps } from 'class-variance-authority'

import { DisclosureGlyph } from '../collapsible'
import { openOnInvalid } from '../collapsible/openPanels'
import { Icon, iconHost, type IconName } from '../../foundations/icon'
import { useMergedRef } from '../../utils/assignRef'
import { cx, resolveClassName } from '../../utils/className'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { useReleaseMark } from '../../utils/useReleaseMark'
import styles from './accordion.module.css'
import { moveAccordionFocus } from './keyboard'

/*
 * Accordion (§10.13): long reference content scanned by heading.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: accordion.module.css; CVA function `accordion`.
 * - Axes: `glyph` → disclosure | plusminus (the disclosure glyph at the row's end,
 *   or the outline circle holding + / −, the documented alternate);
 *   `headed` → `headed` (a --border-size-2 --primary12 rule above the first
 *   item, when the accordion follows a heading); `primary`, `secondary` →
 *   scales module classes (`secondary` unused).
 * - Compound variants: none.
 * - Defaults: glyph disclosure, headed false; color axes: none.
 * - Color fallback: inherits the scope.
 * - States: trigger `data-panel-open` → the glyph's arrows turn inward, in
 *   --primary12 [D273]; `:hover` (not disabled) → the bare-text
 *   underline on the title (--role-accent at --border-size-2, offset
 *   --size-px-1), the disclosure glyph unchanged, the plus/minus glyph at
 *   the next tier's weight (§10.1 icon states) [D181]; `:active` → the glyph
 *   the press brings, already turned (`data-released`) [D271]; `:focus-visible`
 *   → ring around the row, inside the column; `data-disabled` → title and
 *   glyph --role-muted. Item `data-open` → no fill change. Panel
 *   `data-starting-style` / `data-ending-style` → the clip reveal, instant
 *   under --motionNotOK [D91].
 * - Parts: base, item, header, trigger, icon, words (title, description),
 *   glyph, panel (+ `content`).
 * - Scope: none. Container: none; inherits its context.
 */
export const accordion = cva(styles.base, {
  variants: {
    glyph: {
      disclosure: styles.disclosure,
      plusminus: styles.plusminus,
    },
    headed: {
      true: styles.headed,
    },
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
  defaultVariants: {
    glyph: 'disclosure',
    headed: false,
  },
})

type AccordionVariants = VariantProps<typeof accordion>
export type AccordionGlyph = NonNullable<AccordionVariants['glyph']>

interface AccordionContextValue {
  glyph: AccordionGlyph
  /** The root of an accordion that keeps one row open. */
  single?: React.RefObject<HTMLElement | null>
}

const AccordionContext = React.createContext<AccordionContextValue>({ glyph: 'disclosure' })

/** Props for Accordion: Base UI Accordion Root props plus the glyph, headed and color axes. */
export type AccordionProps<Value = unknown> = BaseAccordion.Root.Props<Value> & {
  /**
   * `disclosure` (default): the expand/collapse glyph at the row's end
   * [D109]. `plusminus`: the outline circle holding + or −, the documented
   * alternate for product UI. Never mix the two on one page.
   */
  glyph?: AccordionVariants['glyph']
  /**
   * Draws a `--border-size-2` `--primary12` rule above the first item. Use
   * it when the accordion directly follows a heading. Default `false`.
   */
  headed?: AccordionVariants['headed']
  /**
   * Primary Radix scale: rules, titles, glyph and panel text. Never
   * defaulted; omitted, it inherits the scope [D133].
   */
  primary?: AccordionVariants['primary']
  /** Secondary Radix scale, accepted for the shared contract; no part uses it. */
  secondary?: AccordionVariants['secondary']
}

/**
 * A set of disclosure rows divided by `--role-rule` rules, including after
 * the last item. Several items may be open at once (`multiple`, default
 * `true`). Closed panels stay in the DOM (`hiddenUntilFound`, default
 * `true`), so find-in-page reaches them and every panel prints expanded, as
 * it is where scripting is off. A row opens by itself when a field inside it
 * fails validation. `defaultValue` counts once, when the Accordion first
 * renders. Never convert an accordion into tabs.
 */
export function Accordion<Value = unknown>(props: AccordionProps<Value>) {
  const {
    glyph,
    headed,
    primary,
    secondary,
    className,
    multiple = true,
    hiddenUntilFound = true,
    defaultValue,
    ref,
    ...rest
  } = props
  const scope = useScopeAttributes()
  // Pressed, a row already shows the sign or the glyph the press brings; the mark tells the module the press is over [D271].
  useReleaseMark()
  const rootRef = React.useRef<HTMLDivElement | null>(null)
  const mergedRef = useMergedRef(ref, rootRef)
  const [initialValue] = React.useState(defaultValue)
  const context = React.useMemo<AccordionContextValue>(
    () => ({ glyph: glyph ?? 'disclosure', single: multiple ? undefined : rootRef }),
    [glyph, multiple]
  )
  return (
    <AccordionContext.Provider value={context}>
      <BaseAccordion.Root<Value>
        {...mergeProps(rest, {
          onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) =>
            moveAccordionFocus(event, rest.orientation),
        })}
        {...scope}
        ref={mergedRef}
        defaultValue={initialValue}
        multiple={multiple}
        hiddenUntilFound={hiddenUntilFound}
        className={resolveClassName(className, (extra) =>
          accordion({ glyph, headed, primary, secondary, className: extra })
        )}
      />
    </AccordionContext.Provider>
  )
}

type HeadingLevel = 2 | 3 | 4 | 5 | 6

const headingTags = {
  2: <h2 />,
  3: <h3 />,
  4: <h4 />,
  5: <h5 />,
  6: <h6 />,
} as const satisfies Record<HeadingLevel, React.ReactElement>

/** Props for AccordionItem: Base UI Accordion Item props (without `title`) plus the row content. */
export type AccordionItemProps = Omit<BaseAccordion.Item.Props, 'title'> & {
  /**
   * The row's title, `type-subhead` in `--primary12`. Write it to stand
   * alone: it becomes the printed heading.
   */
  title: React.ReactNode
  /**
   * One line under the title that says what is inside ("Elected, two-year
   * terms"), so that nobody has to open the row to know: `type-caption` in
   * `--role-muted`. It is read after the title in the row's button, but the
   * panel is named by the title alone. Keep it to a line; the panel holds
   * the rest.
   */
  description?: React.ReactNode
  /**
   * An optional leading subject symbol (§6.10), Material Symbols Rounded at
   * the tag tier; the panel indents to the title column. Dropped below
   * 360 px so the title keeps its width.
   */
  icon?: IconName
  /** The heading level wrapping the trigger. Default `3`. */
  headingLevel?: HeadingLevel
  /** Props for the panel, such as `keepMounted`. */
  panelProps?: Omit<BaseAccordion.Panel.Props, 'children'>
}

/**
 * One row: a heading wrapping the trigger (optional icon, title with an
 * optional line under it, glyph at the row's end, top-aligned to the title's
 * first line) and the panel. The
 * whole row is the target. There is no fill change when it opens.
 */
export function AccordionItem(props: AccordionItemProps) {
  const {
    title,
    description,
    icon,
    headingLevel = 3,
    panelProps,
    className,
    children,
    ...rest
  } = props
  const { glyph, single } = React.useContext(AccordionContext)
  const { className: panelClassName, ...panelRest } = panelProps ?? {}
  const id = React.useId()
  const described = description != null && description !== false
  // A title alone is the trigger's whole name, which Base UI gives the panel.
  const titleId = described ? id : undefined

  return (
    <BaseAccordion.Item
      {...rest}
      className={resolveClassName(className, (extra) => cx(styles.item, extra))}
    >
      <BaseAccordion.Header className={styles.header} render={headingTags[headingLevel]}>
        <BaseAccordion.Trigger
          className={glyph === 'plusminus' ? `${styles.trigger} ${iconHost}` : styles.trigger}
        >
          {icon ? <Icon name={icon} size="tag" className={styles.icon} /> : null}
          <span className={styles.words}>
            <span id={titleId} className={styles.title}>
              {title}
            </span>
            {described ? <span className={styles.description}>{description}</span> : null}
          </span>
          {glyph === 'plusminus' ? (
            // The trigger hosts the sign's hover and press weight (§10.1) [D181].
            <span className={`${styles.glyph} ${styles.circle}`} aria-hidden="true">
              <Icon name="add" weight="interactive" className={styles.plus} />
              <Icon name="remove" weight="interactive" className={styles.minus} />
            </span>
          ) : (
            <DisclosureGlyph size="row" className={styles.glyph} />
          )}
        </BaseAccordion.Trigger>
      </BaseAccordion.Header>
      <BaseAccordion.Panel
        {...(titleId ? { 'aria-labelledby': titleId } : null)}
        {...mergeProps<'div'>(
          { onInvalidCapture: (event) => openOnInvalid(event, single?.current) },
          panelRest as React.ComponentPropsWithRef<'div'>
        )}
        className={resolveClassName(panelClassName, (extra) => cx(styles.panel, extra))}
      >
        <div className={styles.content}>{children}</div>
      </BaseAccordion.Panel>
    </BaseAccordion.Item>
  )
}

