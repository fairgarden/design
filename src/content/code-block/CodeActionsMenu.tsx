'use client'

import * as React from 'react'
import type { UseCodeResult } from '@fairgarden/docs/useCode'

import { Button } from '../../actions/button'
import { Toggle } from '../../actions/toggle'
import { ToggleGroup } from '../../actions/toggle-group'
import { Select } from '../../forms/select'
import {
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuPopup,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
} from '../../overlays/menu'
import { MenuMorphTrigger } from '../../overlays/menu/morph'
import { Tooltip, TooltipPopup, TooltipProvider, TooltipTrigger } from '../../overlays/tooltip'
import { Icon, type IconName } from '../../foundations/icon'
import { FileTabsControl } from '../../navigation/file-tabs'
import { say, VisuallyHidden } from '../../utils/words'
import { openableUrl } from './CodeBlockFrame'
import { useCodeBlockWords } from './CodeBlockWords'
import styles from './code-block.module.css'

/*
 * Internal to Code Block and Demo: the header's actions, as fg-docs'
 * CodeActionsMenu lays them out, passed to File Tabs as its `controls`.
 * One named file gets the inline row of quiet icon-only Buttons (`text`:
 * no edge at rest, File Tabs draws it on hover and focus; each named by a
 * Tooltip), with the TS | JS segmented switch (lightened here only: a
 * --border-size-1 --role-rule edge, the selected half by weight, not a
 * fill; `transformGroup` / `transformToggle`) and the variant Select in
 * front, in the controls' cell beside the file's label: the row is
 * end-aligned, and the controls that join after hydration (the TS | JS
 * switch, a code controller's Reset) come first, so they take their room
 * from the label and the controls already painted stay put. Several files, and a
 * nameless file (which has no header row), get the "More actions" Menu,
 * whose trigger is a FileTabsControl holding the vertical ⋮ at the tag
 * tier: File Tabs always hangs it outside the frame's inline-end edge (an
 * ear, its --fgd-size-hit hit area in that gutter; the page leaves
 * --fgd-size-file-tabs-control free there); opening it grows the ear's
 * outline (or, from the keyboard, its inset ring) into the menu's frame,
 * the Menu's outline morph [D204]. A nameless file whose only
 * action is copy hangs that instead: a FileTabsControl holding
 * `content_copy` at the inline tier (16 px), "Copy code", in the ⋮'s slot. Every handler is useCode's (or
 * useCopier's, for the link); a copy confirms with a toast, never in the
 * header or the menu (CodeBlockToasts).
 * Not exported from the index.
 */

export type CodeActionsMenuProps = {
  /** The inline row (one named file) instead of the menu (several files, or a nameless one). */
  inline: boolean
  /** `useCode().selectedFileName`, for the action labels. */
  fileName: string | undefined
  /** `useCode().copy`. */
  onCopy?: UseCodeResult['copy']
  /** Copies the selected file's deep link (`useCopier`); omitted without a slug. */
  onCopyLink?: (event: React.MouseEvent<Element>) => void
  /** `useCode().selectedFileUrl`. Hidden for `file://` URLs, as in the source. */
  fileUrl?: string
  /** `useCode().copyMarkdown`, offered with several files only. */
  onCopyMarkdown?: UseCodeResult['copyMarkdown']
  /** `useCode().reset`: defined only with a `CodeControllerContext`. */
  onReset?: UseCodeResult['reset']
  /** The TS | JS switch; `anchor` is the inline switch or the ⋮ trigger, for scroll anchoring. */
  jsTransform?: { enabled: boolean; onToggle: (enabled: boolean, anchor: HTMLElement | null) => void }
  /** Two or more variants; `anchor` is the Select or the ⋮ trigger. */
  variants?: {
    items: readonly { value: string; label: string }[]
    selected: string | undefined
    onChange: (value: string, anchor: HTMLElement | null) => void
  }
}

/** The languages' own names, the same in every language. */
const TRANSFORM_LABELS = { off: 'TS', on: 'JS' } as const

/** One icon-only action: a small quiet (`text`) Button named by its Tooltip; File Tabs draws its edge on hover and focus. */
function IconAction({
  icon,
  label,
  onClick,
  href,
  className,
}: {
  icon: IconName
  label: React.ReactNode
  onClick?: (event: React.MouseEvent<Element>) => void
  href?: string
  className?: string
}) {
  const button = href ? (
    <Button
      variant="text"
      iconOnly
      size="sm"
      icon={icon}
      className={className}
      nativeButton={false}
      render={<a href={href} target="_blank" rel="noreferrer noopener" />}
    >
      {label}
    </Button>
  ) : (
    <Button variant="text" iconOnly size="sm" icon={icon} className={className} onClick={onClick}>
      {label}
    </Button>
  )
  return (
    <Tooltip>
      <TooltipTrigger render={button} />
      <TooltipPopup>{label}</TooltipPopup>
    </Tooltip>
  )
}

export function CodeActionsMenu(props: CodeActionsMenuProps) {
  const {
    inline,
    fileName,
    onCopy,
    onCopyLink,
    fileUrl,
    onCopyMarkdown,
    onReset,
    jsTransform,
    variants,
  } = props

  // Scroll anchors: the inline switch's and Select's wrappers stay mounted
  // across a swap; in the menu, the items unmount on close, so the trigger
  // anchors instead.
  const switchRef = React.useRef<HTMLSpanElement | null>(null)
  const selectRef = React.useRef<HTMLSpanElement | null>(null)
  const triggerRef = React.useRef<HTMLButtonElement | null>(null)
  const phoneTriggerRef = React.useRef<HTMLButtonElement | null>(null)

  // A `file://` URL means the build-time rewrite was skipped; it wouldn't open from the browser.
  const sourceUrl = openableUrl(fileUrl)
  const words = useCodeBlockWords()
  const copyLabel = say(words.copy, fileName)
  const linkLabel = say(words.copyLink, fileName)
  const sourceLabel = say(words.viewSource, fileName)

  // The actions as menu items: the ⋮ menu's (several files, a nameless one) and, on a phone, a one-file header's.
  const menuItems = (anchor: React.RefObject<HTMLButtonElement | null>) => (
    <>
      {onCopy ? (
        <MenuItem icon="content_copy" onClick={onCopy}>
          {copyLabel}
        </MenuItem>
      ) : null}
      {onCopyLink ? (
        <MenuItem icon="link" onClick={onCopyLink}>
          {linkLabel}
        </MenuItem>
      ) : null}
      {sourceUrl ? (
        <MenuItem
          icon="open_in_new"
          closeOnClick
          render={<a href={sourceUrl} target="_blank" rel="noreferrer noopener" />}
        >
          {sourceLabel}
        </MenuItem>
      ) : null}
      {onCopyMarkdown ? (
        <MenuItem icon="content_copy" onClick={onCopyMarkdown}>
          {words.copyMarkdown}
        </MenuItem>
      ) : null}
      {jsTransform ? (
        <>
          <MenuSeparator />
          <MenuCheckboxItem
            checked={jsTransform.enabled}
            closeOnClick={false}
            onCheckedChange={(enabled) => jsTransform.onToggle(enabled, anchor.current)}
          >
            {words.transform}
          </MenuCheckboxItem>
        </>
      ) : null}
      {variants ? (
        <>
          <MenuSeparator />
          <MenuRadioGroup
            value={variants.selected}
            onValueChange={(value) => variants.onChange(String(value), anchor.current)}
          >
            {variants.items.map((item) => (
              <MenuRadioItem key={item.value} value={item.value} closeOnClick>
                {item.label}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </>
      ) : null}
      {onReset ? (
        <MenuItem icon="restart_alt" onClick={onReset}>
          {words.reset}
        </MenuItem>
      ) : null}
    </>
  )

  if (inline) {
    // End-aligned, and late controls first: Reset (a code controller's) and
    // the TS | JS switch join after hydration (the loading state can't know
    // them), so they enter at the row's start, taking room from the label,
    // and the Select and Buttons painted from the first frame keep their
    // places.
    return (
      <TooltipProvider>
        {onReset ? <IconAction icon="restart_alt" label={words.reset} onClick={onReset} className={styles.wideOnly} /> : null}
        {jsTransform ? (
          <span ref={switchRef} className={`${styles.transformSwitch} ${styles.wideOnly}`}>
            <ToggleGroup
              variant="segmented"
              className={styles.transformGroup}
              aria-label={words.transform}
              value={[jsTransform.enabled ? 'on' : 'off']}
              onValueChange={(value) => {
                // Pressing the pressed cell would empty a single group; keep one side on.
                if (value.length === 0) return
                const enabled = value[value.length - 1] === 'on'
                if (enabled !== jsTransform.enabled) jsTransform.onToggle(enabled, switchRef.current)
              }}
            >
              <Toggle value="off" size="sm" className={styles.transformToggle}>
                {TRANSFORM_LABELS.off}
              </Toggle>
              <Toggle value="on" size="sm" className={styles.transformToggle}>
                {TRANSFORM_LABELS.on}
              </Toggle>
            </ToggleGroup>
          </span>
        ) : null}
        {variants ? (
          <span ref={selectRef} className={`${styles.variantSelect} ${styles.wideOnly}`}>
            <Select
              aria-label={words.variant}
              className={styles.variantControl}
              items={variants.items}
              value={variants.selected ?? null}
              onValueChange={(value) => {
                if (value != null) variants.onChange(value, selectRef.current)
              }}
            />
          </span>
        ) : null}
        {onCopy ? <IconAction icon="content_copy" label={copyLabel} onClick={onCopy} className={styles.wideOnly} /> : null}
        {onCopyLink ? <IconAction icon="link" label={linkLabel} onClick={onCopyLink} className={styles.wideOnly} /> : null}
        {sourceUrl ? <IconAction icon="open_in_new" label={sourceLabel} href={sourceUrl} className={styles.wideOnly} /> : null}
        {onCopyMarkdown ? (
          <IconAction icon="content_copy" label={words.copyMarkdown} onClick={onCopyMarkdown} className={styles.wideOnly} />
        ) : null}
        {/* On a phone the actions above give way to one ⋮ Button opening them as a menu, so the file's name keeps its room [D246]. */}
        <Menu>
          <Tooltip>
            <TooltipTrigger
              render={
                <MenuMorphTrigger
                  ref={phoneTriggerRef}
                  render={
                    <Button variant="text" iconOnly size="sm" icon="more_vert" className={styles.phoneOnly}>
                      {words.more}
                    </Button>
                  }
                />
              }
            />
            <TooltipPopup>{words.more}</TooltipPopup>
          </Tooltip>
          <MenuPopup align="end">{menuItems(phoneTriggerRef)}</MenuPopup>
        </Menu>
      </TooltipProvider>
    )
  }

  // A nameless file whose one action is copy: that action hangs by itself,
  // one click, in the ⋮'s slot and geometry (a FileTabsControl: the same
  // ear, hit area, hover outline and corner wrap). If another action joins
  // later (a TS | JS transform worked out in the browser), the ⋮ takes the
  // slot instead: the same box, only the glyph changes. (Several files
  // always offer copy Markdown too, so they never land here.)
  const copyOnly =
    onCopy !== undefined &&
    !onCopyLink &&
    !sourceUrl &&
    !onCopyMarkdown &&
    !onReset &&
    !jsTransform &&
    !variants
  if (copyOnly) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <FileTabsControl onClick={onCopy}>
              <Icon name="content_copy" size="inline" weight="interactive" />
              <VisuallyHidden>{copyLabel}</VisuallyHidden>
            </FileTabsControl>
          }
        />
        <TooltipPopup>{copyLabel}</TooltipPopup>
      </Tooltip>
    )
  }

  return (
    <Menu>
      <Tooltip>
        <TooltipTrigger
          render={
            <MenuMorphTrigger ref={triggerRef} render={<FileTabsControl />}>
              <Icon name="more_vert" size="tag" weight="interactive" />
              <VisuallyHidden>{words.more}</VisuallyHidden>
            </MenuMorphTrigger>
          }
        />
        <TooltipPopup>{words.more}</TooltipPopup>
      </Tooltip>
      <MenuPopup align="end">{menuItems(triggerRef)}</MenuPopup>
    </Menu>
  )
}
