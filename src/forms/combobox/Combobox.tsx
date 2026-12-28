'use client'

import * as React from 'react'
import { Combobox as BaseCombobox } from '@base-ui/react/combobox'
import { cva, type VariantProps } from 'class-variance-authority'

import { chip, chipParts } from '../../actions/chip'
import { dangerScale, useFieldInvalid } from '../field'
import { Ground } from '../../foundations/ground'
import { Icon, iconHost, type IconName } from '../../foundations/icon'
import { OutlineMorphFrame } from '../../foundations/outline-morph'
import {
  useOutlineMorphRoot,
  useTypingMorphPolicy,
} from '../../foundations/outline-morph/useOutlineMorphRoot'
import { useLocale } from '../../utils/ClientProvider'
import { highlightMatch } from '../../utils/highlightMatch'
import { StatusGlyph } from '../../utils/StatusGlyph'
import { OverlayScope, overlayAttributes, overlayScaleClassName } from '../../utils/overlay'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { useEarlyAnswer } from '../../utils/useEarlyAnswer'
import { say, VisuallyHidden, type Words } from '../../utils/words'
import styles from './combobox.module.css'

/*
 * Combobox (§10.6): a value chosen from a filtered list (countries,
 * species, members), with optional multiple selection shown as chips.
 * Under about 15 options, use Select.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: combobox.module.css; CVA function `combobox`.
 * - Axes: `multiple` → multiple (the box wraps chips and grows); `plate` →
 *   plate; `primary`, `secondary` → scales module classes.
 * - Compound variants: none. Defaults: multiple false, plate false; color
 *   axes none.
 * - Color fallback: box and chips inherit the scope (chips take the
 *   Combobox's scales); while the Field is invalid, its danger scale
 *   (§10.2) [D129]. Popup: the `white` preset's defaults.
 * - States: box `:hover` (not disabled) → edge per [D140]; `data-focused` →
 *   the ring on any focus [D90]; `data-invalid` → error edge;
 *   `data-disabled` → dotted edge, --role-muted, clear hidden;
 *   `data-popup-open` → edge --primary12, chevron rotated. Item
 *   `data-highlighted` → --primary4 plus the start bar [D145];
 *   `data-selected` → leading ✓ plus --font-weight-6; `data-disabled` →
 *   --role-muted. Popup: the outline morph or nothing; it opens and
 *   closes at once [D205].
 * - Parts: base (the box), input, icon, clear, trigger, chips (each a
 *   removable chip, the Chip module's parts through `chipParts` on Base
 *   UI's Chip and ChipRemove, plus `chip` for its keyboard ring, stack
 *   guard and print comma), popup, list, item,
 *   itemIndicator, group, groupLabel, empty, status, addRow; plus match.
 * - Scope: `popup` renders in its Base UI Portal and declares a nested
 *   `white` page scope, writes no `data-theme`, and takes the [D92] frame
 *   [D139, D156]. `plate` → the box is a nested `white` Ground.
 * - Container: none; inherits its context.
 * - Outline morph [D204]: on by default (`morph={false}` opts out). The
 *   box's ring (drawn on any focus) grows into the popup's frame and back
 *   onto it (foundations/outline-morph, ring `focus-within`); the frame
 *   renders beside the popup in its Positioner, and the popup answers
 *   `data-outline-morph`. Typing policy: explicit opens and the first open
 *   of a focus session morph; later opens and closes caused by typing are
 *   instant, as every open without the morph is [D205]. Filtering
 *   resizes the open popup its own way. No box style changes.
 */
export const combobox = cva(styles.base, {
  variants: {
    multiple: {
      true: styles.multiple,
    },
    plate: {
      true: styles.plate,
    },
    // Color axes: never defaulted [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
  defaultVariants: {
    multiple: false,
    plate: false,
  },
})

type ComboboxVariants = VariantProps<typeof combobox>

/** A chosen value's chip: the Chip module's removable chip, on Base UI's Chip. */
const chipClassName = chip({ removable: true })

/** One option: a string value and the words the list and the input show. */
export type ComboboxOption = {
  value: string
  label: string
  disabled?: boolean
}

/** A titled group of options. */
export type ComboboxOptionGroup = {
  /** The group label, in `typeLabel` caps. */
  label: string
  items: readonly ComboboxOption[]
}

type ComboboxItems = readonly ComboboxOption[] | readonly ComboboxOptionGroup[]

type ComboboxValue<Multiple extends boolean | undefined> = Multiple extends true
  ? ComboboxOption[]
  : ComboboxOption | null

type RootProps<Multiple extends boolean | undefined> = Omit<
  BaseCombobox.Root.Props<ComboboxOption, Multiple>,
  | 'items'
  | 'children'
  | 'value'
  | 'defaultValue'
  | 'onValueChange'
  | 'itemToStringLabel'
  | 'itemToStringValue'
  | 'isItemEqualToValue'
>

type ComboboxLoadingProps =
  | {
      /** Shows the loading row, in `loadingText`, while suggestions load. */
      loading: boolean | undefined
      /** The loading row's words: "Searching…". */
      loadingText: React.ReactNode
    }
  | { loading?: false; loadingText?: React.ReactNode }

type ComboboxCreateProps =
  | {
      /**
       * Adds the creatable row, in `createText`, when nothing matches exactly
       * (flat lists only). Called with the query; add the option to `items`
       * and select it through `value`.
       */
      onCreate: ((query: string) => void) | undefined
      /** The add row's words, after its +: "Add 'Hemlock'", from a function given what the reader typed. */
      createText: Words<[query: string]>
    }
  | { onCreate?: undefined; createText?: Words<[query: string]> }

type ComboboxChipsProps<Multiple extends boolean | undefined> = Multiple extends true
  ? {
      /** A chip ×'s accessible name: "Remove Oak Savanna", from a function given the chip's label. */
      removeLabel: Words<[label: string]>
    }
  : { removeLabel?: Words<[label: string]> }

/** Props for Combobox: Base UI Combobox.Root props plus the options, rows, and color axes. */
export type ComboboxProps<Multiple extends boolean | undefined = false> =
  ComboboxOwnProps<Multiple> &
    ComboboxLoadingProps &
    ComboboxCreateProps &
    ComboboxChipsProps<Multiple>

type ComboboxOwnProps<Multiple extends boolean | undefined> = RootProps<Multiple> & {
  /** The options, or titled groups. Base UI filters them as the user types. */
  items: ComboboxItems
  /** `true` chooses several values, shown as removable chips in the box. Default `false`. */
  multiple?: Multiple
  /** The chosen option (or options), controlled. */
  value?: ComboboxValue<Multiple>
  /** The initial choice, uncontrolled. */
  defaultValue?: ComboboxValue<Multiple>
  onValueChange?: (
    value: ComboboxValue<Multiple>,
    eventDetails: BaseCombobox.Root.ChangeEventDetails,
  ) => void
  /** The input's placeholder, ending in "…"; never the label. */
  placeholder?: string
  /** A leading icon in the box, such as `search` (inline tier). */
  icon?: IconName
  /** The empty row: "No matches for 'hemlok'", from a function given what the reader typed, or words without it. */
  emptyText: Words<[query: string]>
  /**
   * A fetch failure, shown with the danger glyph instead of silently
   * closing: "Couldn't load suggestions. Keep typing or try again."
   */
  error?: React.ReactNode
  /** The clear ×'s accessible name: "Clear". */
  clearLabel: React.ReactNode
  /** The chevron's accessible name: "Show options". */
  triggerLabel: React.ReactNode
  /** Names the input when no visible label exists. Prefer a `FieldLabel`. */
  'aria-label'?: string
  /** Class names for the box, added after the module's own. */
  className?: string
  /** The box face becomes a nested `white` scope; patterned grounds only. */
  plate?: boolean
  /** Primary Radix scale: edge, value, icons, chips, and focus ring. Never defaulted. */
  primary?: ComboboxVariants['primary']
  /** Secondary Radix scale. Unused at rest; the danger scale while invalid. */
  secondary?: ComboboxVariants['secondary']
  /**
   * The outline morph: the box's focus ring grows into the popup's frame as
   * it opens and shrinks back onto the ring as it closes. Opens you ask for
   * (a click, the chevron, the arrow keys) and the first open after focus
   * arrives morph; later opens and closes caused by typing are instant.
   * Instant under reduced motion; off in forced colors and print, and
   * wherever `--fgd-outline-morph: none` applies. Default `true`; `false`
   * opens and closes the popup at once.
   */
  morph?: boolean
}

const CREATE = '\u0000create:'

function isGroups(items: ComboboxItems): items is readonly ComboboxOptionGroup[] {
  return items.length > 0 && 'items' in items[0]
}

function isCreate(option: ComboboxOption | null | undefined): boolean {
  return option != null && option.value.startsWith(CREATE)
}

/**
 * A Base UI Combobox inside a `Field` (label it with
 * `<FieldLabel nativeLabel={false}>`). Focus stays in the input while the
 * arrow keys highlight rows; Backspace in an empty input focuses the last
 * chip, and a second Backspace removes it.
 */
export function Combobox<Multiple extends boolean | undefined = false>(
  props: ComboboxProps<Multiple>,
) {
  const { locale } = useLocale()
  const {
    items,
    multiple,
    value,
    defaultValue,
    onValueChange,
    inputValue,
    defaultInputValue,
    onInputValueChange,
    placeholder,
    icon,
    emptyText,
    loading = false,
    loadingText,
    error,
    onCreate,
    createText,
    clearLabel,
    triggerLabel,
    removeLabel,
    'aria-label': ariaLabel,
    className,
    plate,
    primary,
    secondary,
    morph = true,
    onOpenChange,
    ...rootProps
  } = props

  const scope = useScopeAttributes()
  const invalid = useFieldInvalid()
  const resolvedSecondary = invalid ? dangerScale : secondary

  // The outline morph follows the root's open state, with the typing policy [D204].
  const typing = useTypingMorphPolicy()
  const outline = useOutlineMorphRoot({
    open: rootProps.open,
    defaultOpen: rootProps.defaultOpen,
    onOpenChange,
    morph,
    ring: 'focus-within',
    instant: typing.instant,
  })

  // The query, for match marking and the add row.
  const [innerQuery, setInnerQuery] = React.useState(String(defaultInputValue ?? ''))
  const query = inputValue !== undefined ? String(inputValue) : innerQuery

  // The value is held here so the creatable row never becomes the value.
  const [innerValue, setInnerValue] = React.useState<ComboboxOption | ComboboxOption[] | null>(
    () => (defaultValue ?? (multiple ? [] : null)) as ComboboxOption | ComboboxOption[] | null,
  )
  const currentValue = value !== undefined ? value : innerValue

  const trimmed = query.trim()
  const creatable =
    onCreate !== undefined &&
    trimmed !== '' &&
    !isGroups(items) &&
    !items.some((option) => option.label.trim().toLocaleLowerCase() === trimmed.toLocaleLowerCase())
  const viewItems: ComboboxItems = creatable
    ? [...(items as readonly ComboboxOption[]), { value: `${CREATE}${trimmed}`, label: trimmed }]
    : items

  const handleValueChange = (
    next: ComboboxOption | ComboboxOption[] | null,
    details: BaseCombobox.Root.ChangeEventDetails,
  ) => {
    const created = Array.isArray(next) ? next.find(isCreate) : isCreate(next) ? next : null
    if (created) {
      onCreate?.(created.label)
      return
    }
    setInnerValue(next)
    onValueChange?.(next as ComboboxValue<Multiple>, details)
  }

  const handleInputValueChange = (next: string, details: BaseCombobox.Root.ChangeEventDetails) => {
    setInnerQuery(next)
    onInputValueChange?.(next, details)
  }

  const inputRef = React.useRef<HTMLInputElement | null>(null)
  useEarlyAnswer(inputRef)

  const boxClassName = combobox({
    multiple,
    plate,
    primary: plate ? undefined : primary,
    secondary: plate ? undefined : resolvedSecondary,
    className,
  })

  // Base UI removes the last chip on the first Backspace in an empty input;
  // focus it instead, so the chip's own Backspace removes it next.
  const chipsRef = React.useRef<HTMLDivElement | null>(null)
  const inputNode = (
    <BaseCombobox.Input
      ref={inputRef}
      className={styles.input}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onKeyDown={(event) => {
        if (!multiple || event.key !== 'Backspace' || event.nativeEvent.isComposing) return
        if (event.currentTarget.value !== '' || rootProps.disabled || rootProps.readOnly) return
        const chips = chipsRef.current?.querySelectorAll<HTMLElement>(`.${styles.chip}`)
        const last = chips?.[chips.length - 1]
        if (!last) return
        event.preventBaseUIHandler()
        event.preventDefault()
        last.focus()
      }}
    />
  )

  const boxChildren = (
    <>
      {icon ? <Icon name={icon} className={styles.icon} /> : null}
      {multiple ? (
        <BaseCombobox.Chips ref={chipsRef} className={styles.chips}>
          <BaseCombobox.Value>
            {(chosen: ComboboxOption[]) =>
              chosen.map((option) => (
                <BaseCombobox.Chip
                  key={option.value}
                  className={`${chipClassName} ${styles.chip}`}
                  aria-label={option.label}
                >
                  <span className={chipParts.label}>{option.label}</span>
                  <BaseCombobox.ChipRemove
                    className={`${chipParts.remove} ${iconHost}`}
                  >
                    <Icon name="close" weight="interactive" />
                    <VisuallyHidden>{say(removeLabel, option.label)}</VisuallyHidden>
                  </BaseCombobox.ChipRemove>
                  <svg className={chipParts.edge} aria-hidden="true" focusable="false">
                    <rect className={chipParts.edgeLine} width="100%" height="100%" />
                  </svg>
                </BaseCombobox.Chip>
              ))
            }
          </BaseCombobox.Value>
          {inputNode}
        </BaseCombobox.Chips>
      ) : (
        inputNode
      )}
      <BaseCombobox.Clear className={`${styles.clear} ${iconHost}`}>
        <Icon name="close" weight="interactive" />
        <VisuallyHidden>{clearLabel}</VisuallyHidden>
      </BaseCombobox.Clear>
      <BaseCombobox.Trigger
        className={`${styles.trigger} ${iconHost}`}
        // Base UI points the chevron at the field label; its name is `triggerLabel`.
        aria-labelledby={undefined}
      >
        <Icon name="expand_more" weight="interactive" className={styles.chevron} />
        <VisuallyHidden>{triggerLabel}</VisuallyHidden>
      </BaseCombobox.Trigger>
      <svg className={styles.edge} aria-hidden="true" focusable="false">
        <rect className={styles.edgeLine} width="100%" height="100%" />
      </svg>
    </>
  )

  const renderOption = (option: ComboboxOption) =>
    isCreate(option) ? (
      <BaseCombobox.Item
        key={option.value}
        value={option}
        className={[styles.item, styles.addRow].join(' ')}
      >
        <Icon name="add" className={styles.addGlyph} />
        <span className={styles.itemText}>{say(createText, option.label)}</span>
      </BaseCombobox.Item>
    ) : (
      <BaseCombobox.Item
        key={option.value}
        value={option}
        disabled={option.disabled}
        className={styles.item}
      >
        <BaseCombobox.ItemIndicator className={styles.itemIndicator}>
          <Icon name="check" />
        </BaseCombobox.ItemIndicator>
        <span className={styles.itemText}>{highlightMatch(option.label, query, styles.match, locale)}</span>
      </BaseCombobox.Item>
    )

  return (
    <BaseCombobox.Root<ComboboxOption, Multiple>
      {...(rootProps as RootProps<Multiple>)}
      onOpenChange={outline.onOpenChange}
      multiple={multiple}
      items={viewItems}
      value={currentValue as BaseCombobox.Root.Props<ComboboxOption, Multiple>['value']}
      onValueChange={
        handleValueChange as BaseCombobox.Root.Props<ComboboxOption, Multiple>['onValueChange']
      }
      inputValue={inputValue}
      defaultInputValue={defaultInputValue}
      onInputValueChange={handleInputValueChange}
      itemToStringLabel={(option: ComboboxOption) => option.label}
      itemToStringValue={(option: ComboboxOption) => option.value}
      isItemEqualToValue={(option: ComboboxOption, chosen: ComboboxOption) =>
        option.value === chosen.value
      }
    >
      {plate ? (
        <BaseCombobox.InputGroup
          ref={outline.refs?.sourceRef}
          onFocus={typing.onFocus}
          className={boxClassName}
          render={
            <Ground
              preset="white"
              kind="face"
              primary={primary ?? undefined}
              secondary={resolvedSecondary ?? undefined}
              render={<div />}
            />
          }
        >
          {boxChildren}
        </BaseCombobox.InputGroup>
      ) : (
        <BaseCombobox.InputGroup
          {...scope}
          ref={outline.refs?.sourceRef}
          onFocus={typing.onFocus}
          className={boxClassName}
        >
          {boxChildren}
        </BaseCombobox.InputGroup>
      )}
      <BaseCombobox.Portal>
        <BaseCombobox.Positioner className={styles.positioner} sideOffset={8} collisionPadding={16}>
          <BaseCombobox.Popup
            ref={outline.refs?.targetRef}
            {...overlayAttributes}
            className={[styles.popup, overlayScaleClassName].join(' ')}
          >
            <OverlayScope>
              <ComboboxStatusRow loading={loading} loadingText={loadingText} error={error} />
              <BaseCombobox.Empty className={styles.empty}>
                {loading || error ? null : say(emptyText, query)}
              </BaseCombobox.Empty>
              <BaseCombobox.List className={styles.list}>
                {isGroups(viewItems)
                  ? viewItems.map((group, index) => (
                      <React.Fragment key={group.label}>
                        {index > 0 ? <BaseCombobox.Separator className={styles.separator} /> : null}
                        <BaseCombobox.Group items={group.items} className={styles.group}>
                          <BaseCombobox.GroupLabel className={styles.groupLabel}>
                            {group.label}
                          </BaseCombobox.GroupLabel>
                          <BaseCombobox.Collection>
                            {(option: ComboboxOption) => renderOption(option)}
                          </BaseCombobox.Collection>
                        </BaseCombobox.Group>
                      </React.Fragment>
                    ))
                  : (option: ComboboxOption) => renderOption(option)}
              </BaseCombobox.List>
            </OverlayScope>
          </BaseCombobox.Popup>
          {outline.refs ? <OutlineMorphFrame ref={outline.refs.frameRef} /> : null}
        </BaseCombobox.Positioner>
      </BaseCombobox.Portal>
    </BaseCombobox.Root>
  )
}

/**
 * The loading row (`loadingText`, busy wording) and the fetch-failure
 * row, in a polite live region that stays mounted. The failure carries the
 * danger scale for its glyph.
 */
function ComboboxStatusRow({
  loading,
  loadingText,
  error,
}: {
  loading: boolean
  loadingText: React.ReactNode
  error: React.ReactNode
}) {
  const scope = useScopeAttributes()
  return (
    <BaseCombobox.Status className={styles.status}>
      {loading ? (
        loadingText
      ) : error ? (
        <span
          {...scope}
          className={[styles.statusError, secondaryScaleVariants[dangerScale]].join(' ')}
        >
          <StatusGlyph status="danger" className={styles.statusGlyph} />
          <span>{error}</span>
        </span>
      ) : null}
    </BaseCombobox.Status>
  )
}
