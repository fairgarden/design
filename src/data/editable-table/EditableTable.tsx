'use client'

import * as React from 'react'

import { Button } from '../../actions/button'
import { Checkbox } from '../../forms/checkbox'
import { Field, FieldLabel } from '../../forms/field'
import { Input } from '../../forms/input'
import { Select } from '../../forms/select'
import {
  Dialog,
  DialogActions,
  DialogBody,
  DialogClose,
  DialogPopup,
  DialogTitle,
  DialogTopBar,
} from '../../overlays/dialog'
import { useLocale } from '../../utils/ClientProvider'
import { cx } from '../../utils/className'
import { formatNumber, parseNumber } from '../../utils/numerals'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { say, VisuallyHidden, type Words } from '../../utils/words'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeaderCell, TableRow } from '../table'
import styles from './editable-table.module.css'

/*
 * Editable Table (§8.15) [D220]: a Table (§8.2) whose cells edit in place on
 * a wide screen, with a filter above it. Light by design: one cell at a
 * time, committed on Enter or on leaving it, no formulas, no selection of
 * ranges. Below 768 px of the table the rows stack as records (the Table's
 * `stack` strategy) and each record's Edit button opens the row in a sheet
 * (the Dialog, full screen there), because a cell edited in place is too
 * small a target on a phone.
 *
 * Implementation (CSS Modules; composes the Table, Dialog and form controls)
 * - Module: editable-table.module.css; no CVA function of its own: the
 *   Table carries the axes (`primary`, `secondary`, `density`).
 * - States: a text or number cell is a button showing its value: `:hover`
 *   (not disabled) → the --role-soft-hover fill, an outline under forced
 *   colors [D181]; `:focus-visible` → the ring inset in the cell. Editing,
 *   the cell holds an Input; `aria-invalid` on a value it can't take. Select
 *   and checkbox cells are their controls at every width.
 * - Parts: base (the wrapper), filter, empty, cellButton, cellValue,
 *   cellText, editor, hiddenLabel, inlineControl, rowTitle, rowEdit,
 *   sheetFields. `EditableCell` is the in-place cell on its own: put it in
 *   any TableCell to compose a Table of your own with editable cells.
 * - Container: the Table's own (stacked records below 768 px of it); the
 *   inline editors and the rows' Edit buttons switch with it.
 */

/** How a column's cells are edited: text, a number, a choice among options, or a checkbox. Omitted, the column reads only. */
export type EditableTableEditor =
  | 'text'
  | 'number'
  | 'checkbox'
  | { type: 'select'; options: readonly { value: string; label: string }[] }

/** One column: which field of the row it shows, its name, and how its cells edit. */
export interface EditableTableColumn<Row> {
  /** The row's field. */
  key: Extract<keyof Row, string>
  /** The column's name: its heading, the label of its field in the sheet, and its cells' words. */
  header: string
  /** How its cells edit. Omitted, the column reads only. */
  editor?: EditableTableEditor
  /** Right-aligned tabular figures. */
  numeric?: boolean
  /** A value the cell must have: empty, it isn't saved. */
  required?: boolean
  /** The value as shown: a number in the locale's format, a date. Default: the value as text (a select's option label). */
  format?: (row: Row) => React.ReactNode
}

type EditableTableFilterProps =
  | {
      /** A filter field above the table, with this label: "Find a member". It matches any column's text. */
      filterLabel: string | undefined
      /** What shows when no row matches: "No members match 'hemlok'", from a function given the query. */
      emptyText: Words<[query: string]>
    }
  | { filterLabel?: undefined; emptyText?: Words<[query: string]> }

/** Props for EditableTable: the rows, their columns, the change handler, and the words. */
export type EditableTableProps<Row> = EditableTableFilterProps & {
  /** The table's caption: what the rows are. */
  caption: React.ReactNode
  /** The rows, in order. */
  rows: readonly Row[]
  /** Each row's stable key: an id. */
  getRowKey: (row: Row) => string
  /** The column whose cell names its row: the row header, and the title of its stacked record and its sheet. */
  rowHeader: Extract<keyof Row, string>
  /** The columns, in order. */
  columns: readonly EditableTableColumn<Row>[]
  /** Called with the row as edited, and as it was, whenever a cell or the sheet saves. */
  onRowChange: (next: Row, previous: Row) => void
  /** Read before a cell's value on its edit button, and its field's name: "Edit dues, Maya Ortiz", from a function given the column and the row. */
  editCellLabel: Words<[column: string, row: string]>
  /** A stacked record's Edit button, and its sheet's title: "Edit Maya Ortiz", from a function given the row. */
  editLabel: Words<[row: string]>
  /** The sheet's save button: "Save". */
  saveLabel: React.ReactNode
  /** The sheet's cancel button: "Cancel". */
  cancelLabel: React.ReactNode
  /** The sheet's close button's accessible name: "Close". */
  closeLabel: React.ReactNode
  /** The Table's density. */
  density?: 'compact' | 'default'
  /** Primary Radix scale, for the Table. Never defaulted. */
  primary?: PrimaryScale | null
  /** Secondary Radix scale, for the Table. Never defaulted. */
  secondary?: RadixScale | null
  /** Classes for the wrapper. */
  className?: string
}

type Value = unknown

function text(value: Value): string {
  return value == null ? '' : String(value)
}

/** A value as its editor starts from: a number in the locale's digits and decimal mark ("12,5" in de-DE), else its text. */
function draftOf(value: Value, editor: unknown, locale: string): string {
  return editor === 'number' && typeof value === 'number' ? formatNumber(value, locale) : text(value)
}

function optionLabel(editor: EditableTableEditor | undefined, value: Value): string | null {
  if (editor == null || typeof editor === 'string') return null
  return editor.options.find((option) => option.value === value)?.label ?? null
}

/**
 * A value as a cell shows it: a select's option label, a number as its
 * editor writes it (the locale's digits and decimal mark, ungrouped, every
 * decimal kept: a year stays 2026, a rate 0.12345), or the value as text.
 * A column's `format` is where grouping or rounding belongs.
 */
function shownText(editor: EditableTableEditor | undefined, value: Value, locale: string): string {
  return optionLabel(editor, value) ?? (typeof value === 'number' ? formatNumber(value, locale) : text(value))
}

/** What a cell shows: the column's format, else its value as `shownText` writes it. */
function display<Row>(column: EditableTableColumn<Row>, row: Row, locale: string): React.ReactNode {
  if (column.format) return column.format(row)
  return shownText(column.editor, row[column.key], locale)
}

/** The text a filter matches: every column's value as the cells show it. */
function haystack<Row>(columns: readonly EditableTableColumn<Row>[], row: Row, locale: string): string {
  return columns.map((column) => shownText(column.editor, row[column.key], locale)).join(' ')
}

/** A typed draft as the column's value, or `undefined` when the column can't take it; a number is read in the locale's marks and digits. */
function parse<Row>(column: EditableTableColumn<Row>, draft: string, locale: string): Value | undefined {
  const trimmed = draft.trim()
  if (trimmed === '') return column.required ? undefined : column.editor === 'number' ? null : ''
  if (column.editor === 'number') {
    const number = parseNumber(trimmed, locale)
    return number != null && Number.isFinite(number) ? number : undefined
  }
  return draft
}

/** Props for EditableCell: the value, how it shows, its name, and the commit handler. */
export type EditableCellProps = {
  /** The value. */
  value: string | number | null | undefined
  /** The value as shown: formatted, a placeholder for none. */
  children: React.ReactNode
  /** The cell's edit button's name and its field's label: "Edit dues, Maya Ortiz". */
  label: React.ReactNode
  /** Text (default) or a number. */
  type?: 'text' | 'number'
  /** A value the cell must have: empty, it isn't saved. */
  required?: boolean
  /** Called with the value typed, when Enter or leaving the cell saves it. */
  onCommit: (value: string | number | null) => void
  className?: string
}

/**
 * One cell edited in place, inside a TableCell: a button showing its
 * value, and while editing an Input laid over the cell, the value held unseen
 * under it so the column keeps its width. Enter or leaving saves, Escape cancels, a
 * value it can't take stays open and invalid; focus returns to the button, unless it has
 * left for another field.
 * In stacked records (below 768 px of the table) it shows the value as text.
 */
export function EditableCell(props: EditableCellProps) {
  const { value, children, label, type = 'text', required, onCommit, className } = props
  const { locale } = useLocale()
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState('')
  const [invalid, setInvalid] = React.useState(false)
  const button = React.useRef<HTMLButtonElement | null>(null)
  const returnFocus = React.useRef(false)
  React.useEffect(() => {
    if (editing || !returnFocus.current) return
    returnFocus.current = false
    button.current?.focus()
  }, [editing])

  const finish = (save: boolean, focusBack = true) => {
    if (save) {
      const parsed = parse({ editor: type, required } as EditableTableColumn<unknown>, draft, locale)
      if (parsed === undefined) {
        setInvalid(true)
        return
      }
      if (!Object.is(parsed, value)) onCommit(parsed as string | number | null)
    }
    returnFocus.current = focusBack
    setInvalid(false)
    setEditing(false)
  }

  // While editing, the value stays where it was, unseen, so it keeps the column's width; the Input lies over the cell and adds none.
  const editor = editing ? (
    <Field className={cx(styles.editor, type === 'number' ? styles.numericEditor : undefined)} invalid={invalid}>
      <FieldLabel className={styles.hiddenLabel}>{label}</FieldLabel>
      <Input
        autoFocus
        type="text"
        inputMode={type === 'number' ? 'decimal' : undefined}
        required={required}
        value={draft}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
          setDraft(event.target.value)
          setInvalid(false)
        }}
        onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => {
          // Enter and Escape in an input method's own window pick or drop its word.
          if (event.nativeEvent.isComposing) return
          if (event.key === 'Enter') {
            event.preventDefault()
            finish(true)
          } else if (event.key === 'Escape') {
            event.preventDefault()
            finish(false)
          }
        }}
        // Tab, or a press on another field, has taken focus where it belongs: it is not called back.
        onBlur={(event: React.FocusEvent<HTMLInputElement>) => finish(true, event.relatedTarget == null)}
      />
    </Field>
  ) : null
  return (
    <span className={cx(styles.cell, className)}>
      <button
        ref={button}
        type="button"
        aria-hidden={editing || undefined}
        tabIndex={editing ? -1 : undefined}
        className={cx(styles.cellButton, type === 'number' ? styles.numeric : undefined, editing ? styles.held : undefined)}
        onClick={() => {
          setDraft(draftOf(value, type, locale))
          setInvalid(false)
          setEditing(true)
        }}
      >
        <VisuallyHidden>{label} </VisuallyHidden>
        <span className={styles.cellValue}>{children}</span>
      </button>
      {editor}
      <span className={styles.cellText}>{children}</span>
    </span>
  )
}

/**
 * A light editable table: the Table with its cells edited in place
 * on a wide screen, each row in a sheet on a phone, and an optional filter.
 */
export function EditableTable<Row>(props: EditableTableProps<Row>) {
  const {
    caption,
    rows,
    getRowKey,
    rowHeader,
    columns,
    onRowChange,
    filterLabel,
    emptyText,
    editCellLabel,
    editLabel,
    saveLabel,
    cancelLabel,
    closeLabel,
    density,
    primary,
    secondary,
    className,
  } = props
  const { locale } = useLocale()
  const filterId = React.useId()
  const [query, setQuery] = React.useState('')
  const [sheet, setSheet] = React.useState<string | null>(null)
  /** Whether a field of the open sheet has changed. */
  const edited = React.useRef(false)

  const needle = query.trim().toLocaleLowerCase(locale)
  const shown = needle === '' ? rows : rows.filter((row) => haystack(columns, row, locale).toLocaleLowerCase(locale).includes(needle))
  const titleOf = (row: Row) => text(row[rowHeader])

  const commit = (row: Row, column: EditableTableColumn<Row>, value: Value) => {
    if (Object.is(row[column.key], value)) return
    onRowChange({ ...row, [column.key]: value } as Row, row)
  }

  const cellWords = (column: EditableTableColumn<Row>, row: Row) => say(editCellLabel, column.header, titleOf(row))

  const cell = (row: Row, column: EditableTableColumn<Row>) => {
    const editor = column.editor
    if (editor == null) return display(column, row, locale)
    if (editor === 'checkbox') {
      return (
        <span className={styles.inlineControl}>
          <Checkbox checked={row[column.key] === true} onCheckedChange={(checked) => commit(row, column, checked === true)}>
            <VisuallyHidden>{cellWords(column, row)}</VisuallyHidden>
          </Checkbox>
        </span>
      )
    }
    if (typeof editor === 'object') {
      return (
        <Field className={styles.select}>
          <FieldLabel nativeLabel={false} className={styles.hiddenLabel}>
            {cellWords(column, row)}
          </FieldLabel>
          <Select
            variant="underline"
            items={editor.options}
            value={text(row[column.key])}
            onValueChange={(next) => {
              if (next != null) commit(row, column, next)
            }}
          />
        </Field>
      )
    }
    return (
      <EditableCell
        value={row[column.key] as string | number | null | undefined}
        label={cellWords(column, row)}
        type={editor === 'number' ? 'number' : 'text'}
        required={column.required}
        onCommit={(value) => commit(row, column, value)}
      >
        {display(column, row, locale)}
      </EditableCell>
    )
  }

  const sheetRow = sheet == null ? null : (rows.find((row) => getRowKey(row) === sheet) ?? null)

  return (
    <div className={cx(styles.base, className)}>
      {filterLabel != null ? (
        <Field className={styles.filter}>
          <FieldLabel htmlFor={filterId}>{filterLabel}</FieldLabel>
          <Input
            id={filterId}
            type="search"
            icon="filter_list"
            value={query}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)}
          />
        </Field>
      ) : null}
      <Table density={density} primary={primary} secondary={secondary}>
        <TableCaption>{caption}</TableCaption>
        <TableHead>
          <TableRow>
            {columns.map((column) => (
              <TableHeaderCell key={column.key} numeric={column.numeric}>
                {column.header}
              </TableHeaderCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {shown.map((row) => {
            const rowKey = getRowKey(row)
            return (
              <TableRow key={rowKey}>
                {columns.map((column) =>
                  column.key === rowHeader ? (
                    <TableHeaderCell key={column.key} numeric={column.numeric}>
                      <span className={styles.rowTitle}>
                        {cell(row, column)}
                        <Button
                          variant="outline"
                          size="sm"
                          icon="edit"
                          className={styles.rowEdit}
                          onClick={() => {
                            edited.current = false
                            setSheet(rowKey)
                          }}
                        >
                          {say(editLabel, titleOf(row))}
                        </Button>
                      </span>
                    </TableHeaderCell>
                  ) : (
                    <TableCell key={column.key} numeric={column.numeric}>
                      {cell(row, column)}
                    </TableCell>
                  )
                )}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      {filterLabel != null && shown.length === 0 ? (
        <p className={styles.empty} role="status">
          {say(emptyText, query.trim())}
        </p>
      ) : null}
      <Dialog
        open={sheetRow != null}
        disablePointerDismissal
        onOpenChange={(open, details) => {
          if (open) return
          // Nothing keeps what was typed, so Escape never throws it away. The X and Cancel do.
          if (details.reason === 'escape-key' && edited.current) details.cancel()
          else setSheet(null)
        }}
      >
        {sheetRow != null ? (
          <RowSheet
            row={sheetRow}
            columns={columns}
            title={say(editLabel, titleOf(sheetRow))}
            fieldLabel={(column) => column.header}
            saveLabel={saveLabel}
            cancelLabel={cancelLabel}
            closeLabel={closeLabel}
            onEdit={() => {
              edited.current = true
            }}
            onSave={(next) => {
              onRowChange(next, sheetRow)
              setSheet(null)
            }}
          />
        ) : null}
      </Dialog>
    </div>
  )
}

/** The sheet a stacked record edits in: every editable field of its row, then Save and Cancel. */
function RowSheet<Row>({
  row,
  columns,
  title,
  fieldLabel,
  saveLabel,
  cancelLabel,
  closeLabel,
  onEdit,
  onSave,
}: {
  row: Row
  columns: readonly EditableTableColumn<Row>[]
  title: React.ReactNode
  fieldLabel: (column: EditableTableColumn<Row>) => string
  saveLabel: React.ReactNode
  cancelLabel: React.ReactNode
  closeLabel: React.ReactNode
  /** A field has changed. */
  onEdit: () => void
  onSave: (next: Row) => void
}) {
  const formId = React.useId()
  const { locale } = useLocale()
  const [values, setValues] = React.useState<Record<string, Value>>(() =>
    Object.fromEntries(columns.map((column) => [column.key, row[column.key]]))
  )
  const [drafts, setDrafts] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(columns.map((column) => [column.key, draftOf(row[column.key], column.editor, locale)]))
  )
  const [invalid, setInvalid] = React.useState<Record<string, boolean>>({})
  const editable = columns.filter((column) => column.editor != null)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const next: Record<string, Value> = { ...values }
    const wrong: Record<string, boolean> = {}
    for (const column of editable) {
      if (column.editor === 'text' || column.editor === 'number') {
        const value = parse(column, drafts[column.key] ?? '', locale)
        if (value === undefined) wrong[column.key] = true
        else next[column.key] = value
      }
    }
    setInvalid(wrong)
    if (Object.keys(wrong).length > 0) return
    onSave({ ...row, ...next } as Row)
  }

  return (
    <DialogPopup>
      <DialogTopBar>
        <DialogTitle>{title}</DialogTitle>
        <DialogClose label={closeLabel} />
      </DialogTopBar>
      <DialogBody>
        <form id={formId} className={styles.sheetFields} onSubmit={submit} noValidate>
          {editable.map((column) => {
            const editor = column.editor
            if (editor === 'checkbox') {
              return (
                <Checkbox
                  key={column.key}
                  checked={values[column.key] === true}
                  onCheckedChange={(checked) => {
                    onEdit()
                    setValues((was) => ({ ...was, [column.key]: checked === true }))
                  }}
                >
                  {fieldLabel(column)}
                </Checkbox>
              )
            }
            if (typeof editor === 'object') {
              return (
                <Field key={column.key}>
                  <FieldLabel nativeLabel={false}>{fieldLabel(column)}</FieldLabel>
                  <Select
                    items={editor.options}
                    value={text(values[column.key])}
                    onValueChange={(next) => {
                      if (next == null) return
                      onEdit()
                      setValues((was) => ({ ...was, [column.key]: next }))
                    }}
                  />
                </Field>
              )
            }
            return (
              <Field key={column.key} invalid={invalid[column.key] === true}>
                <FieldLabel>{fieldLabel(column)}</FieldLabel>
                <Input
                  type="text"
                  inputMode={editor === 'number' ? 'decimal' : undefined}
                  required={column.required}
                  value={drafts[column.key] ?? ''}
                  onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                    onEdit()
                    setDrafts((was) => ({ ...was, [column.key]: event.target.value }))
                  }}
                />
              </Field>
            )
          })}
        </form>
      </DialogBody>
      <DialogActions>
        <Button variant="solid" type="submit" form={formId}>
          {saveLabel}
        </Button>
        <DialogClose render={<Button variant="outline">{cancelLabel}</Button>} />
      </DialogActions>
    </DialogPopup>
  )
}
