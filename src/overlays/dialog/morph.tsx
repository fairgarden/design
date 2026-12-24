'use client'

import * as React from 'react'
import { Dialog as BaseDialog } from '@base-ui/react/dialog'

import {
  OutlineMorphFrame,
  OutlineMorphLayer,
  type OutlineMorphRefs,
} from '../../foundations/outline-morph'
import { focusable } from '../../forms/form/focusable'
import { useMergedRef } from '../../utils/assignRef'

/*
 * Internal: the outline morph's wiring through a dialog's parts [D206]. Not
 * exported from the Dialog index. `Dialog` and `AlertDialog` provide the
 * refs; their triggers take the source ref, `DialogPopup` (which the Alert
 * Dialog composes) takes the target ref and renders `DialogMorphLayer`
 * after the popup in its portal. The navigation drawer, on the Dialog,
 * wires its own menu Button and sheet through `DialogMorphTrigger` and
 * `DialogMorphPopup`.
 */

/** The nearest dialog root's morph refs, or `null` (`morph={false}`, or outside a root). */
export const DialogMorphContext = React.createContext<OutlineMorphRefs | null>(null)

/** Where the nearest dialog root's popup gives focus back to: its `source`, for an open that had no trigger. */
export const DialogSourceContext = React.createContext<(() => boolean | HTMLElement) | undefined>(undefined)

/** Whether focus can go to an element now. (Base UI may still hold the page inert, which it lifts first.) */
const takesFocus = (element: HTMLElement) =>
  element.isConnected &&
  !element.matches(':disabled') &&
  element.checkVisibility?.({ visibilityProperty: true }) !== false

/** What Base UI marks the root of everything it draws over the page with. */
const LAYER = '[data-base-ui-portal]'

/**
 * Every control around an element, the nearest first: those in the closest
 * container they share, after it and then before it, then those in the one
 * around that. Only on its own layer: a toast over the page is not near it.
 */
function controlsAround(element: HTMLElement): HTMLElement[] {
  const layer = element.closest(LAYER)
  const all = focusable(layer ?? element.ownerDocument.body).filter((other) => other !== element && other.closest(LAYER) === layer)
  const first = all.findIndex((other) => element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING)
  let after = first < 0 ? all.length : first
  let before = after - 1
  const found: HTMLElement[] = []
  for (let within = element.parentElement; within; within = within.parentElement) {
    while (after < all.length && within.contains(all[after])) found.push(all[after++])
    while (before >= 0 && within.contains(all[before])) found.push(all[before--])
  }
  return found
}

/** A ref that doesn't keep its element in memory. */
function useWeakRef<T extends object>(): React.RefObject<T | null> {
  const [ref] = React.useState(() => {
    let held: WeakRef<T> | null = null
    return {
      get current() {
        return held?.deref() ?? null
      },
      set current(value) {
        held = value && new WeakRef(value)
      },
    }
  })
  return ref
}

type DialogRootProps = {
  open?: boolean
  onOpenChange?: (open: boolean, details: BaseDialog.Root.ChangeEventDetails) => void
  source?: React.RefObject<HTMLElement | null>
}

/**
 * A dialog root's `source` [D274]: where the panel grows from and focus goes
 * back to when no trigger opened it. The trigger that was pressed wins: Base
 * UI announces a press on one, with the trigger, and says nothing when the
 * app opens the dialog itself. Call it before `useOutlineMorphRoot`, whose
 * engine reads `opener` as `open` changes.
 *
 * A source that can't take the focus back (hidden, disabled, gone) hands it to
 * the control nearest to it. Once it is gone nothing says where it stood, as
 * when a row's own Delete button asks first, so the controls around it are
 * noted as the dialog opens.
 *
 * All of it is held weakly: a dialog may stay mounted long after the page it
 * was opened from is gone.
 */
export function useDialogSource({ open, onOpenChange, source }: DialogRootProps): {
  opener: React.RefObject<HTMLElement | null>
  onOpenChange: NonNullable<DialogRootProps['onOpenChange']>
  finalFocus: (() => boolean | HTMLElement) | undefined
} {
  const opener = useWeakRef<HTMLElement>()
  /** Whether the open this dialog is on came from a trigger. */
  const triggered = React.useRef(false)
  /** Set from a press on a trigger until the app has answered it: forgets the press. */
  const pressed = React.useRef<(() => void) | null>(null)
  /** The controls around the source as the dialog opened, the nearest first. */
  const around = React.useRef<WeakRef<HTMLElement>[]>([])
  const latest = React.useRef(source)

  const settle = React.useCallback(
    (byTrigger: boolean) => {
      const from = byTrigger ? null : (latest.current?.current ?? null)
      triggered.current = byTrigger
      opener.current = from
      around.current = from ? controlsAround(from).map((control) => new WeakRef(control)) : []
    },
    [opener]
  )

  React.useLayoutEffect(() => {
    latest.current = source
  }, [source])

  // As it opens, and only then: another `source` while it is open doesn't change what opened it.
  React.useLayoutEffect(() => {
    if (open !== true) return
    settle(pressed.current != null)
    pressed.current?.()
  }, [open, settle])

  React.useEffect(() => () => pressed.current?.(), [])

  const handleOpenChange = (next: boolean, details: BaseDialog.Root.ChangeEventDetails) => {
    onOpenChange?.(next, details)
    pressed.current?.()
    if (!next || details.isCanceled) return
    settle(details.trigger != null)
    if (!source || !details.trigger) return
    // An app may open the dialog a while later, or not at all. The press is spent once the person does
    // something else: a dialog the app opens after that is no trigger's.
    const page = details.trigger.ownerDocument
    const forget = () => {
      pressed.current = null
      page.removeEventListener('pointerdown', forget, true)
      page.removeEventListener('keydown', forget, true)
    }
    page.addEventListener('pointerdown', forget, true)
    page.addEventListener('keydown', forget, true)
    pressed.current = forget
  }

  const finalFocus = React.useCallback((): boolean | HTMLElement => {
    if (triggered.current) return true
    const from = source?.current
    // The source itself also where only script can focus it, as all but one of a Toolbar's buttons.
    if (from && takesFocus(from) && (from.tabIndex >= 0 || from.hasAttribute('tabindex'))) return from
    const near = from?.isConnected ? controlsAround(from) : around.current.flatMap((control) => control.deref() ?? [])
    return near.find((control) => control.tabIndex >= 0 && takesFocus(control)) ?? true
  }, [source])

  return { opener, onOpenChange: handleOpenChange, finalFocus: source ? finalFocus : undefined }
}

/**
 * The frame's layer, for a popup with no positioner: fixed, the full
 * viewport, above the popup. Render it after the popup, in its portal.
 */
export function DialogMorphLayer(props: { morph: OutlineMorphRefs | null }) {
  const { morph } = props
  if (!morph) return null
  return (
    <OutlineMorphLayer>
      <OutlineMorphFrame ref={morph.frameRef} />
    </OutlineMorphLayer>
  )
}

/** Base UI's Dialog.Trigger, wired as the nearest dialog root's morph source. */
export function DialogMorphTrigger(props: BaseDialog.Trigger.Props) {
  const { ref, ...rest } = props
  const morph = React.useContext(DialogMorphContext)
  const mergedRef = useMergedRef<HTMLButtonElement>(ref, morph?.sourceRef)
  return <BaseDialog.Trigger {...rest} ref={mergedRef} />
}

/** Base UI's Dialog.Popup, wired as the morph target, with the frame's layer after it. */
export function DialogMorphPopup(props: BaseDialog.Popup.Props) {
  const { ref, ...rest } = props
  const morph = React.useContext(DialogMorphContext)
  const mergedRef = useMergedRef<HTMLDivElement>(ref, morph?.targetRef)
  return (
    <>
      <BaseDialog.Popup {...rest} ref={mergedRef} />
      <DialogMorphLayer morph={morph} />
    </>
  )
}
