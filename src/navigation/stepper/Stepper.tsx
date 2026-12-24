'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { Icon } from '../../foundations/icon'
import { useLocale } from '../../utils/ClientProvider'
import { cx } from '../../utils/className'
import { formatInteger } from '../../utils/numerals'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { say, VisuallyHidden, type Words } from '../../utils/words'
import styles from './stepper.module.css'

/*
 * Stepper (§9.19) [D226]: where a multi-step form stands: a membership
 * application, an onboarding, a donation. Composed of `StepperStep`s in
 * order: done (the selection fill with a check, a button back to it when
 * the stepper takes `onStepChange`), current (`aria-current="step"`, its
 * number ringed) and to come (muted). The path between them is solid where
 * walked and dashed ahead (P5: dashed is a path). Below 640 px of it, only
 * the current step keeps its name, under "Step 2 of 4". Saving a draft to
 * come back to is the app's.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: stepper.module.css; CVA function `stepper`.
 * - Axes: `primary`, `secondary` → scales module classes. Defaults: none.
 * - States: a step's `data-state` done | current | next (from its place, or
 *   its own `state`); a done step's button `:hover` → the bare-text
 *   underline on its name [D181], `:active` → the current step's ringed
 *   marker [D271]; `:focus-visible` → the ring. The solid
 *   line grows to the next marker as a step is done and back as it is not
 *   [D273]: the `li` stays, so its pseudo-element can.
 * - Parts: base, position, list, step, marker, name, description, back.
 * - Container: `base`; below 640 px the names but the current one hide.
 */
export const stepper = cva(styles.base, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type Variants = VariantProps<typeof stepper>

interface StepperContextValue {
  current: number
  onStepChange?: (index: number) => void
  doneLabel: React.ReactNode
  locale: string
}

const StepperContext = React.createContext<StepperContextValue | null>(null)
const IndexContext = React.createContext(0)

/** Props for Stepper: its name, where the person is, the way back, and the words. */
export type StepperProps = {
  /** The list's accessible name: "Application steps". */
  label: string
  /** The current step's index, from 0. */
  current: number
  /** Called with a done step's index when it's pressed. Without it, done steps aren't buttons. */
  onStepChange?: (index: number) => void
  /** Where the person is, over the steps: "Step 2 of 4", from a function given the step and the count. */
  positionLabel: Words<[step: number, count: number]>
  /** Read before a done step's name, hidden on screen: "Done:". */
  doneLabel: React.ReactNode
  /** The steps: `StepperStep`s, in order. */
  children: React.ReactNode
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: Variants['primary']
  /** Secondary Radix scale: a done step's fill. Never defaulted. */
  secondary?: Variants['secondary']
  className?: string
}

/** Where a multi-step form stands (§9.19). */
export function Stepper(props: StepperProps) {
  const { label, current, onStepChange, positionLabel, doneLabel, children, primary, secondary, className } = props
  const { locale } = useLocale()
  const scope = useScopeAttributes()
  const steps = React.Children.toArray(children)
  return (
    <StepperContext.Provider value={{ current, onStepChange, doneLabel, locale }}>
      <nav {...scope} aria-label={label} className={stepper({ primary, secondary, className })}>
        {/* Past the last step, when all are done, the person is still at the last. */}
        <p className={styles.position}>{say(positionLabel, Math.min(current + 1, steps.length), steps.length)}</p>
        <ol className={styles.list}>
          {steps.map((step, index) => (
            <IndexContext.Provider key={index} value={index}>
              {step}
            </IndexContext.Provider>
          ))}
        </ol>
      </nav>
    </StepperContext.Provider>
  )
}

/** Props for StepperStep: its name, a line under it, and its state when the app sets it. */
export type StepperStepProps = {
  /** Its name: "Contact details". */
  label: React.ReactNode
  /** A line under its name: "2 minutes". Hidden with the name below 640 px. */
  description?: React.ReactNode
  /** Its state. Default: from its place against the stepper's `current`. */
  state?: 'done' | 'current' | 'next'
  className?: string
}

/** One step (§9.19). */
export function StepperStep(props: StepperStepProps) {
  const { label, description, state: stateProp, className } = props
  const stepper = React.useContext(StepperContext)
  const index = React.useContext(IndexContext)
  const current = stepper?.current ?? 0
  const state = stateProp ?? (index < current ? 'done' : index === current ? 'current' : 'next')
  const own = React.useRef<HTMLSpanElement | null>(null)
  const pressed = React.useRef(false)
  // A done step that is pressed becomes the current one, and is a button no longer: focus stays
  // on it, where it would fall back to the page. An app that moves focus on, to the step's first
  // question, does so after this.
  React.useLayoutEffect(() => {
    if (state !== 'current' || !pressed.current) return
    pressed.current = false
    own.current?.focus()
  }, [state])
  const marker = (
    <span className={styles.marker} aria-hidden="true">
      {state === 'done' ? <Icon name="check" size="inline" /> : formatInteger(index + 1, stepper?.locale ?? 'en-US')}
    </span>
  )
  const name = (
    <span className={styles.name}>
      {state === 'done' ? <VisuallyHidden>{stepper?.doneLabel} </VisuallyHidden> : null}
      {label}
      {description != null ? <span className={styles.description}>{description}</span> : null}
    </span>
  )
  return (
    <li className={cx(styles.step, className)} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
      {state === 'done' && stepper?.onStepChange != null ? (
        <button
          type="button"
          className={styles.back}
          onClick={() => {
            pressed.current = true
            stepper.onStepChange?.(index)
          }}
          // The app held the person where they were, and they have gone on: the press is spent.
          onBlur={() => {
            pressed.current = false
          }}
        >
          {marker}
          {name}
        </button>
      ) : (
        <span ref={own} className={styles.back} tabIndex={state === 'current' ? -1 : undefined}>
          {marker}
          {name}
        </span>
      )}
    </li>
  )
}
