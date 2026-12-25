'use client'

import * as React from 'react'
import { useRender } from '@base-ui/react/use-render'
import { mergeProps } from '@base-ui/react/merge-props'
import type { Form as BaseForm } from '@base-ui/react/form'
import { cva, type VariantProps } from 'class-variance-authority'

import { Button } from '../../actions/button'
import { Checkbox } from '../../forms/checkbox'
import { Field, FieldError, FieldLabel } from '../../forms/field'
import { Form, FormRow } from '../../forms/form'
import { Ground } from '../../foundations/ground'
import { Input } from '../../forms/input'
import { StatusGlyph, statusScales } from '../../utils/StatusGlyph'
import { VisuallyHidden } from '../../utils/words'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import styles from './newsletter.module.css'

/*
 * Newsletter Signup (§11.11): email capture as the inline footer form, the
 * straddle card, a band or a ruled row. A Base UI Form holding Field parts
 * (Label, Input, Error), an optional consent Checkbox and a submit Button;
 * the result renders in place, in a polite live region. Never a pop-up, a
 * multi-step flow or a modal.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: newsletter.module.css; CVA functions `newsletter` and
 *   `newsletterStatus`.
 * - Axes: `kind` → inline | straddle | band | ruled → same-named classes;
 *   `grained` → `grained` (the straddle card takes grain and its fields sit
 *   on `white` face plates, light islands); `reading` → `reading` (the
 *   straddle card on reference and editorial pages: from --lg-n-above it
 *   aligns to the reading column's start edge and widens to the reading
 *   measure [D187]); `primary`, `secondary` → scales module classes.
 *   `newsletterStatus`: `status` → success | warning (§1.5.4).
 * - Compound variants: none.
 * - Defaults: kind inline, grained false, reading false; color axes: none
 *   [D133].
 * - Color fallback: inherits the scope (or the card's `royal` field). The
 *   submit's own class aliases the scope's action scale (the butted cell's
 *   `solid` Button, or the §9.2 pill); the Field in error passes the danger
 *   scale; the status part takes green or amber as its secondary [D129].
 * - States: `aria-busy` on the form (from `busy`) → "Sending…" at the held
 *   width, no spinner [D84]; success replaces the form and takes focus.
 *   Field, Input, Checkbox and Button states live in their own modules
 *   (`data-invalid`, `data-focused`, `data-checked`, `data-disabled`, the
 *   D140 field hover, the D181 action hover). Legal links are §9.3 Links.
 * - Parts: base, card, content, layout, intro, icon, heading (bandHeading
 *   on the band), pitch,
 *   formArea, form, fields, consent, buttedCell (the Input's action cell),
 *   submit, legal, status (`newsletterStatus`: statusGlyph, statusText),
 *   printLine.
 * - Scope: `card` is a `royal` field (`<Ground kind="field">`, always dark)
 *   for `straddle`, the page's one royal card, or an optional `leaf` or
 *   `amber` campaign field for `band` [D177, D178]. On a grained card each
 *   field box is a `white` face plate (Input `plate`) [D149, D179].
 * - Container: `content` is the inline-size container named `newsletter`;
 *   the band's field-and-pill row (480) and 6 + 6 split (768) and the
 *   ruled row's three cells (768) query it. Baseline: the field row
 *   flex-wraps and the ruled row stacks, with viewport fallbacks at
 *   --md-n-above and --lg-n-above. The Form is its own `form` container, so
 *   Email and the postal code share a row from 480 px of form width. The straddle
 *   card's width cap is a frame rule on the viewport (§5.10.2) [D163].
 */
export const newsletter = cva(styles.base, {
  variants: {
    kind: {
      inline: styles.inline,
      straddle: styles.straddle,
      band: styles.band,
      ruled: styles.ruled,
    },
    grained: {
      true: styles.grained,
    },
    reading: {
      true: styles.reading,
    },
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
  defaultVariants: {
    kind: 'inline',
    grained: false,
    reading: false,
  },
})

/** The status part: success (green) or a server-failure warning (amber). */
export const newsletterStatus = cva(styles.status, {
  variants: {
    status: {
      success: `${styles.success} ${secondaryScaleVariants[statusScales.success]}`,
      warning: `${styles.warning} ${secondaryScaleVariants[statusScales.warning]}`,
    },
  },
})

type NewsletterVariants = VariantProps<typeof newsletter>

/** The result of a submission, shown in place. */
export type NewsletterStatusKind = NonNullable<VariantProps<typeof newsletterStatus>['status']>

/** The values the form submits. */
export interface NewsletterValues {
  email: string
  postcode?: string
  consent?: boolean
}

/** The campaign fields a `band` newsletter may sit in. */
export type NewsletterBandField = 'leaf' | 'amber'

type HeadingLevel = 2 | 3 | 4

/** The optional postal code field. */
export interface NewsletterPostcode {
  /** The field's visible label: "Postal Code". */
  label: React.ReactNode
  /** The label's marker: "(optional)". */
  marker?: React.ReactNode
}

type NewsletterBusyProps =
  | {
      /** While the submission is pending: the form is inert and `aria-busy`. */
      busy: boolean | undefined
      /** The submit's words while busy, held at the rest width: "Sending…". */
      busyLabel: React.ReactNode
    }
  | { busy?: false; busyLabel?: React.ReactNode }

type NewsletterStatusProps =
  | {
      /**
       * The result: `success` replaces the form with the ● glyph, `successTitle`
       * and `statusMessage`, and moves focus there; `warning` (a server
       * failure) shows the ▲ glyph and `statusMessage` above the submit.
       */
      status: NewsletterStatusKind | undefined
      /** The status word for success, before `statusMessage`: "Subscribed". */
      successTitle: React.ReactNode
    }
  | { status?: 'warning'; successTitle?: React.ReactNode }

interface NewsletterCommonProps extends Omit<
  useRender.ComponentProps<'section'>,
  'children' | 'onSubmit'
> {
  /**
   * The heading: `typeItemhead` (inline, straddle, ruled) or `typeH2`
   * in `--role-heading` (band). It names the section.
   */
  heading: React.ReactNode
  /** The heading level. Default `2`. */
  headingLevel?: HeadingLevel
  /** A one-line pitch, `typeBodyUi`, ≤ 2 lines. */
  pitch?: React.ReactNode
  /**
   * The legal or consent line, `typeSmall` at weight 600; links are Links,
   * underlined at rest.
   */
  legal?: React.ReactNode
  /** The email field's visible label: "Email Address" (title case). */
  emailLabel: React.ReactNode
  /** A placeholder: an example only, never the label; end it with "…". */
  emailPlaceholder?: string
  /**
   * The error shown when the email is missing or malformed: "Enter an email
   * address, like name@example.org."
   */
  emailError: React.ReactNode
  /** Adds a postal code field. It shares Email's row from 480 px of form width. */
  postcode?: NewsletterPostcode
  /** Adds an optional consent Checkbox with this label. */
  consent?: React.ReactNode
  /**
   * The submit's label (and the butted cell's accessible name), title case,
   * untracked: "Subscribe".
   */
  submitLabel: React.ReactNode
  /** The one sentence that goes with the status: what happened, and what to do about a failure. */
  statusMessage?: React.ReactNode
  /** What the ▲ says to assistive technology, before a failure's `statusMessage`: "Warning:". Omitted, only the eye sees it. */
  warningLabel?: React.ReactNode
  /** Called with the values once the form validates. */
  onSubscribe?: (values: NewsletterValues, details: BaseForm.SubmitEventDetails) => void
  /** The short URL printed in place of the form, after `printLabel`: "example.org/newsletter" (no protocol). */
  printUrl: string
  /** What the print says before `printUrl`: "Subscribe at". */
  printLabel: React.ReactNode
  /** Primary Radix scale: text, field edges, and focus rings. Never defaulted. */
  primary?: NewsletterVariants['primary']
  /** Secondary Radix scale: the icon, band heading, and link underlines. Never defaulted. */
  secondary?: NewsletterVariants['secondary']
}

interface NewsletterInlineProps extends NewsletterCommonProps {
  /**
   * `inline` (default): the footer form, icon → heading → pitch → a field
   * with the butted 64 × 48 px submit cell. `straddle`: the `royal` card
   * across the night band's seam. `band`: a large headline with field and
   * pill, on the page ground or a campaign field. `ruled`: a ruled row of
   * prompt, input, and square submit cells.
   */
  kind?: 'inline'
  /**
   * The block-tier icon before the heading (an envelope), an `aria-hidden`
   * SVG in `currentColor`, which takes `--role-accent`.
   */
  icon?: React.ReactNode
  grained?: never
  reading?: never
  field?: never
}

interface NewsletterStraddleProps extends NewsletterCommonProps {
  kind: 'straddle'
  icon?: never
  /** The card takes grain, and its fields sit on `white` face plates. Default `false`. */
  grained?: boolean
  /**
   * Reference and editorial pages: from `--lg-n-above` the card aligns to
   * the reading column's start edge and widens to the reading measure;
   * scene pages keep `--fgd-container-step`, centered. Default `false`.
   */
  reading?: boolean
  field?: never
}

interface NewsletterBandProps extends NewsletterCommonProps {
  kind: 'band'
  icon?: never
  grained?: never
  reading?: never
  /** Sets the band in a campaign field (`leaf` or `amber`, the page's one campaign field). */
  field?: NewsletterBandField
}

interface NewsletterRuledProps extends NewsletterCommonProps {
  kind: 'ruled'
  icon?: never
  grained?: never
  reading?: never
  field?: never
}

/**
 * Props for Newsletter: `section` props, the kind (with its card options),
 * the heading and copy, the fields, the submission state, the print URL, and
 * the color axes.
 */
export type NewsletterProps = (
  | NewsletterInlineProps
  | NewsletterStraddleProps
  | NewsletterBandProps
  | NewsletterRuledProps
) &
  NewsletterBusyProps &
  NewsletterStatusProps

/** Its heading starts no sheet in a long-form print (utils/print.css). */
const printAside = { 'data-print': 'aside' }

const headingTags = { 2: 'h2', 3: 'h3', 4: 'h4' } as const

/**
 * The newsletter signup. At most one per page besides the footer block;
 * when a page carries one, the footer shows only a link. In print it
 * becomes one 0.75 pt box: the heading, `printLabel`, and `printUrl`.
 */
export function Newsletter(props: NewsletterProps) {
  const {
    kind,
    grained,
    reading,
    field,
    icon,
    heading,
    headingLevel = 2,
    pitch,
    legal,
    emailLabel,
    emailPlaceholder,
    emailError,
    postcode,
    consent,
    submitLabel,
    busyLabel,
    busy = false,
    status,
    statusMessage,
    successTitle,
    warningLabel,
    onSubscribe,
    printUrl,
    printLabel,
    primary,
    secondary,
    render,
    ref,
    className,
    ...rest
  } = props

  const scope = useScopeAttributes()
  const headingId = React.useId()
  const resolvedKind = kind ?? 'inline'
  const HeadingTag = headingTags[headingLevel]
  const isStraddle = resolvedKind === 'straddle'

  const statusRef = React.useRef<HTMLDivElement | null>(null)

  // Success replaces the form; focus moves to the message [D58].
  React.useEffect(() => {
    if (status === 'success') statusRef.current?.focus()
  }, [status])

  const plate = isStraddle && grained === true
  const inlineCell = resolvedKind === 'inline'

  const statusNode =
    status != null ? (
      <div
        {...scope}
        ref={statusRef}
        role="status"
        tabIndex={-1}
        className={newsletterStatus({ status })}
      >
        <StatusGlyph status={status} className={styles.statusGlyph} label={null} />
        <p className={styles.statusText}>
          {status === 'success' ? (
            <>
              {successTitle != null ? (
                <strong className={styles.statusTitle}>{successTitle}</strong>
              ) : null}
              {successTitle != null && statusMessage != null ? ' ' : null}
              {statusMessage}
            </>
          ) : (
            <>
              <VisuallyHidden>{warningLabel}</VisuallyHidden> {statusMessage}
            </>
          )}
        </p>
      </div>
    ) : null

  const emailField = (
    <Field name="email" className={styles.emailField}>
      <FieldLabel>{emailLabel}</FieldLabel>
      {inlineCell ? (
        <Input
          type="email"
          required
          autoComplete="email"
          placeholder={emailPlaceholder}
          butted="end"
          action={busy ? { label: submitLabel, busy, busyLabel } : { label: submitLabel }}
        />
      ) : (
        <Input
          type="email"
          required
          autoComplete="email"
          placeholder={emailPlaceholder}
          plate={plate}
        />
      )}
      <FieldError>{emailError}</FieldError>
    </Field>
  )

  const postcodeField =
    postcode != null ? (
      <Field name="postcode" className={styles.postcodeField}>
        <FieldLabel marker={postcode.marker}>{postcode.label}</FieldLabel>
        <Input autoComplete="postal-code" plate={plate} className={styles.postcode} />
      </Field>
    ) : null

  const submit = inlineCell ? null : (
    <Button
      type="submit"
      variant="solid"
      size={resolvedKind === 'ruled' ? 'lg' : 'md'}
      aria-busy={busy || undefined}
      className={styles.submit}
    >
      {busy ? busyLabel : submitLabel}
    </Button>
  )

  const legalNode = legal != null ? <p className={styles.legal}>{legal}</p> : null

  const form =
    status === 'success' ? (
      statusNode
    ) : (
      <Form<Record<string, unknown>>
        busy={busy}
        className={styles.form}
        onFormSubmit={(values, details) => {
          onSubscribe?.(
            {
              email: String(values.email ?? ''),
              postcode: values.postcode == null ? undefined : String(values.postcode),
              consent: values.consent == null ? undefined : Boolean(values.consent),
            },
            details,
          )
        }}
      >
        <div className={styles.fields}>
          {postcodeField ? (
            <FormRow>
              {emailField}
              {postcodeField}
            </FormRow>
          ) : (
            emailField
          )}
          {resolvedKind === 'band' ? submit : null}
        </div>
        {consent != null ? (
          <Checkbox name="consent" className={styles.consent}>
            {consent}
          </Checkbox>
        ) : null}
        {statusNode}
        {isStraddle ? legalNode : null}
        {resolvedKind === 'band' ? null : submit}
        {isStraddle ? null : legalNode}
      </Form>
    )

  const content = (
    <div className={styles.content}>
      <div className={styles.layout}>
        <div className={styles.intro}>
          {inlineCell && icon != null ? (
            <span className={styles.icon} aria-hidden="true">
              {icon}
            </span>
          ) : null}
          <HeadingTag
            id={headingId}
            className={resolvedKind === 'band' ? styles.bandHeading : styles.heading}
          >
            {heading}
          </HeadingTag>
          {pitch != null ? <p className={styles.pitch}>{pitch}</p> : null}
        </div>
        <div className={styles.formArea}>
          {form}
        </div>
      </div>
      <p className={styles.printLine}>
        {printLabel} <span className={styles.printUrl}>{printUrl}</span>
      </p>
    </div>
  )

  const cardPreset = isStraddle ? 'royal' : field
  const body =
    cardPreset != null ? (
      <Ground
        kind="field"
        preset={cardPreset}
        render={<div />}
        className={grained ? `${styles.card} ${styles.grainedCard}` : styles.card}
      >
        {content}
      </Ground>
    ) : (
      content
    )

  return useRender({
    defaultTagName: resolvedKind === 'inline' ? 'div' : 'section',
    render,
    ref,
    props: mergeProps<'section'>(
      {
        ...scope,
        ...printAside,
        // A section is named by its heading; the inline form's `div` is generic, so it takes no name.
        'aria-labelledby': resolvedKind === 'inline' && render == null ? undefined : headingId,
        className: newsletter({
          kind: resolvedKind,
          grained: isStraddle && grained === true,
          reading: isStraddle && reading === true,
          primary,
          secondary,
          className,
        }),
        children: body,
      } as React.ComponentProps<'section'>,
      rest,
    ),
  })
}
