'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { Button } from '../../actions/button'
import { useFocusAfterRemoval } from '../../actions/chip/useFocusAfterRemoval'
import { Link } from '../../actions/link'
import { Progress } from '../../feedback/progress'
import { Icon } from '../../foundations/icon'
import { useLocale } from '../../utils/ClientProvider'
import { cx } from '../../utils/className'
import { localeTag } from '../../utils/direction'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { StatusMark } from '../../utils/StatusMark'
import { useEarlyAnswer } from '../../utils/useEarlyAnswer'
import styles from './file-upload.module.css'

/*
 * File Upload and File List (§10.24) [D223]: files added to a record (a
 * member's documents, a receipt, the minutes) and the list of what is
 * attached. The drop zone is a dashed frame (provisional, §4 [D35]) with a
 * Button that opens the browser's file picker; files dropped on it go to the
 * same native input, so a plain form posts them. The list shows each file's
 * name, size in the locale's units, an upload's Progress (§10.18), an
 * error's status glyph and words, and a remove button.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: file-upload.module.css; CVA functions `fileUpload`, `fileList`.
 * - Axes: `primary`, `secondary` → scales module classes. Defaults: none.
 * - States: the zone's `data-dragging` → its edge solid --primary12 on the
 *   --role-soft-hover fill (a line and a fill, never a fill alone [D12]);
 *   `data-disabled` → --role-muted, the dotted edge [D16]. Buttons and links
 *   own theirs.
 * - Parts: base, glyph, label, description, browse, input; list, item,
 *   itemIcon, itemBody, itemName, itemMeta, itemError, itemRemove.
 */
export const fileUpload = cva(styles.base, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

export const fileList = cva(styles.list, {
  variants: {
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type Variants = VariantProps<typeof fileUpload>

/** Props for FileUpload: what to attach, its words, and the files handler. */
export type FileUploadProps = {
  /** What to attach: "Attach receipts". It names the zone and its file input. */
  label: React.ReactNode
  /** What is accepted, under the label: "PDF or image, up to 10 MB". */
  description?: React.ReactNode
  /** The button that opens the file picker: "Choose Files". */
  browseLabel: React.ReactNode
  /** Beside the button where a pointer can drop: "or drop them here". */
  dropLabel?: React.ReactNode
  /** Called with the files chosen or dropped: those `accept` takes, and only the first without `multiple`. */
  onFiles?: (files: File[]) => void
  /** Called with dropped files the zone turned away (not in `accept`, or past the first without `multiple`), so the app can say why. */
  onReject?: (files: File[]) => void
  /** The input's `accept`: ".pdf,image/*". */
  accept?: string
  /** More than one file at once. */
  multiple?: boolean
  /** Posts the files under this name with a plain form. */
  name?: string
  disabled?: boolean
  /** Primary Radix scale. Never defaulted. */
  primary?: Variants['primary']
  /** Secondary Radix scale. Never defaulted. */
  secondary?: Variants['secondary']
  className?: string
}

/**
 * Whether `file` matches an `accept` list as the file picker reads it: a
 * comma-separated list of extensions (".pdf"), MIME types ("image/png") and
 * wildcards ("image/*"); an empty list takes any file.
 */
export function accepts(file: File, accept: string | undefined): boolean {
  const rules = (accept ?? '')
    .split(',')
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean)
  if (rules.length === 0) return true
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return rules.some((rule) =>
    rule.startsWith('.') ? name.endsWith(rule) : rule.endsWith('/*') ? type.startsWith(rule.slice(0, -1)) : type === rule
  )
}

/** A drop zone and file picker. */
export function FileUpload(props: FileUploadProps) {
  const { label, description, browseLabel, dropLabel, onFiles, onReject, accept, multiple, name, disabled, primary, secondary, className } = props
  const scope = useScopeAttributes()
  const input = React.useRef<HTMLInputElement | null>(null)
  useEarlyAnswer(input)
  const labelId = React.useId()
  const descriptionId = React.useId()
  const [dragging, setDragging] = React.useState(false)
  // The button stands in for the input, so the input leaves the tab order, but only once there is a script to run the button.
  const [scripted, setScripted] = React.useState(false)
  React.useEffect(() => setScripted(true), [])

  const take = (files: FileList | null) => {
    if (files && files.length > 0) onFiles?.(Array.from(files))
  }

  return (
    <div
      {...scope}
      className={fileUpload({ primary, secondary, className })}
      data-dragging={dragging ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      onDragOver={(event) => {
        if (disabled) return
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
      }}
      onDrop={(event) => {
        if (disabled) return
        event.preventDefault()
        setDragging(false)
        // A drop takes what the picker would: the files `accept` allows, and only the first without `multiple`.
        const dropped = Array.from(event.dataTransfer.files)
        const allowed = dropped.filter((file) => accepts(file, accept))
        const kept = multiple ? allowed : allowed.slice(0, 1)
        const turnedAway = dropped.filter((file) => !kept.includes(file))
        if (turnedAway.length > 0) onReject?.(turnedAway)
        if (kept.length === 0) return
        // The kept files go to the input too, so a plain form posts them.
        if (input.current) {
          try {
            const transfer = new DataTransfer()
            for (const file of kept) transfer.items.add(file)
            input.current.files = transfer.files
          } catch {
            // Browsers that refuse it still hand the files to `onFiles`.
          }
        }
        onFiles?.(kept)
      }}
    >
      <Icon name="upload" size="block" className={styles.glyph} />
      <p id={labelId} className={styles.label}>
        {label}
      </p>
      {description != null ? (
        <p id={descriptionId} className={styles.description}>
          {description}
        </p>
      ) : null}
      <div className={styles.browse}>
        <Button variant="outline" size="sm" icon="attach_file" disabled={disabled} onClick={() => input.current?.click()} aria-describedby={description != null ? descriptionId : undefined}>
          {browseLabel}
        </Button>
        {dropLabel != null ? <span className={styles.description}>{dropLabel}</span> : null}
      </div>
      <input
        ref={input}
        type="file"
        className={styles.input}
        tabIndex={scripted ? -1 : undefined}
        aria-labelledby={labelId}
        accept={accept}
        multiple={multiple}
        name={name}
        disabled={disabled}
        onChange={(event) => take(event.target.files)}
      />
    </div>
  )
}

/** Props for FileList: `ul` props. */
export type FileListProps = React.ComponentPropsWithRef<'ul'> & {
  /** Primary Radix scale. Never defaulted. */
  primary?: Variants['primary']
  /** Secondary Radix scale. Never defaulted. */
  secondary?: Variants['secondary']
}

/** The files attached, one to a row. */
export function FileList(props: FileListProps) {
  const { primary, secondary, className, ...rest } = props
  return <ul {...rest} className={fileList({ primary, secondary, className })} />
}

type RemoveProps =
  | {
      /** Removes the file. With it, a remove button ends the row. */
      onRemove: (() => void) | undefined
      /** The remove button's name: "Remove receipt.pdf". */
      removeLabel: React.ReactNode
    }
  | { onRemove?: undefined; removeLabel?: React.ReactNode }

/** Props for FileListItem: the file, its upload's state, and its words. */
export type FileListItemProps = RemoveProps & {
  /** The file's name. */
  name: string
  /** Its size in bytes, shown in the locale's units. */
  size?: number
  /** Where it opens, once uploaded. */
  href?: string
  /** An upload in progress, 0–100: a Progress bar under the name. */
  progress?: number
  /** The upload's Progress label, read with its value: "Uploading". */
  progressLabel?: React.ReactNode
  /** Why the upload failed: shown with the danger glyph. */
  error?: React.ReactNode
  /** The danger glyph's word: "Error". */
  errorLabel?: string
  className?: string
}

const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const

/** A size in bytes, in the locale's short units: "12 kB", "3.4 MB". */
export function formatFileSize(bytes: number, locale: string): string {
  let value = bytes
  let unit = 0
  while (value >= 1000 && unit < UNITS.length - 1) {
    value /= 1000
    unit += 1
  }
  return new Intl.NumberFormat(localeTag(locale), {
    style: 'unit',
    unit: UNITS[unit],
    unitDisplay: 'short',
    maximumFractionDigits: unit === 0 || value >= 10 ? 0 : 1,
  }).format(value)
}

/** One attached file. */
export function FileListItem(props: FileListItemProps) {
  const { name, size, href, progress, progressLabel, error, errorLabel, onRemove, removeLabel, className } = props
  const { locale } = useLocale()
  const leaving = useFocusAfterRemoval()
  return (
    <li className={cx(styles.item, className)}>
      <Icon name="description" size="tag" className={styles.itemIcon} />
      <div className={styles.itemBody}>
        <p className={styles.itemName}>
          {href != null && progress == null && error == null ? (
            <Link kind="inline" href={href}>
              <bdi>{name}</bdi>
            </Link>
          ) : (
            <bdi>{name}</bdi>
          )}
        </p>
        {size != null ? <p className={styles.itemMeta}>{formatFileSize(size, locale)}</p> : null}
        {progress != null && error == null ? <Progress value={progress} label={progressLabel} /> : null}
        {error != null ? (
          <p className={styles.itemError}>
            <StatusMark status="danger" label={errorLabel ?? null} />
            {error}
          </p>
        ) : null}
      </div>
      {onRemove != null ? (
        <Button {...leaving} iconOnly variant="outline" size="sm" icon="close" className={styles.itemRemove} onClick={onRemove}>
          {removeLabel}
        </Button>
      ) : null}
    </li>
  )
}
