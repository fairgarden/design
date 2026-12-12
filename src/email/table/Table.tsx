import * as React from 'react'
import { Column, Hr, Row, Section, markAsElement } from 'react-email'

import { emailScope, expandEmail } from '../../utils/email/expand'
import { Paragraph as Text } from '../../utils/email/paragraph'
import {
  componentNode,
  ownAttributes,
  resolve,
  writtenElsewhere,
  type EmailScope,
  type Read,
} from '../../utils/email/scope'
import { borderPx, px, sizePx } from '../../utils/email/tokens'
import { typeNarrow, typeStyle, type TypeRole } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { outlookHidden, printOnly } from '../../utils/email/print'
import { fits, LeaderLine } from '../spec-list/leader'

/** Props for Table: the strategy, density and color axes, and the notes below it. */
export interface TableProps {
  /**
   * The responsive strategy (§8.2). `stack` (default, for records): the
   * email's column is always under the 768 px where the web's records turn
   * back into a table, so each row is a block, its row header over a
   * leader list of header → value. `fit`: ≤ 4 short columns, a table at
   * every width. (The web's `scroll` and `prioritize` need scrolling and a
   * toggle; an email has neither.)
   */
  strategy?: 'stack' | 'fit'
  /** The full matrix grid (`--border-size-1` `--role-rule`), for matrices only: marks in cells, centered headers. */
  grid?: boolean
  /**
   * `compact`: `--size-px-2` × `--size-px-2-5` cell padding and
   * `--role-rule` row rules. `default` (the email's, which has no density
   * scope): `--size-px-2-5` × `--size-px-3`.
   */
  density?: 'compact' | 'default'
  /**
   * The table sits on a saturated ground (≤ 5 rows, one ink): row rules
   * become dotted, in `--role-rule`. Longer data belongs on a nested
   * `white` Ground.
   */
  onSolid?: boolean
  /** Primary Radix scale: every rule and text. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: unused by the table itself. Never defaulted. */
  secondary?: RadixScale
  /**
   * Notes below the table: "Source:" and "Note:" lines in `type-small` and
   * lettered cell notes (§8.12). Define "—" (empty cell) here. Each child
   * (a string or a `p`) is one line.
   */
  notes?: React.ReactNode
  id?: string
  /** `TableCaption`, `TableHead`, `TableBody` and `TableFoot`. */
  children?: React.ReactNode
}

/** Props for TableCaption: the label, the title and the scope note. */
export interface TableCaptionProps {
  /** The table label, e.g. "Table 2", in `type-data`. */
  label?: React.ReactNode
  /** A scope note for units or time zone, in `type-caption`. */
  note?: React.ReactNode
  /** The title, in `type-subhead`. */
  children?: React.ReactNode
}

/** Props for TableHead: its rows. */
export interface TableHeadProps {
  children?: React.ReactNode
}

/** Props for TableBody: its rows and the cadence override. */
export interface TableBodyProps {
  /**
   * The five-row cadence: dotted `--role-rule` rules between rows and a
   * solid one after every fifth row. Default: on when the body holds more
   * than 10 rows.
   */
  cadence?: boolean
  children?: React.ReactNode
}

/** Props for TableFoot: its rows. */
export interface TableFootProps {
  children?: React.ReactNode
}

/** Props for TableRow: the inactive state and the cells. */
export interface TableRowProps {
  /** Sets the row in `--role-muted`. Always add a word ("Refunded"): never tone alone. */
  inactive?: boolean
  children?: React.ReactNode
}

interface CellCommonProps {
  /** Right-aligned lining tabular figures that never wrap; use fixed decimals per column. */
  numeric?: boolean
  colSpan?: number
  rowSpan?: number
  children?: React.ReactNode
}

/** Props for TableHeaderCell: alignment, span and scope. */
export interface TableHeaderCellProps extends CellCommonProps {
  /** Default `col` in the head, `row` in the body and foot. */
  scope?: 'col' | 'row' | 'colgroup' | 'rowgroup'
}

/** Props for TableCell: alignment, span and the stacked label. */
export interface TableCellProps extends CellCommonProps {
  /** The column's label in stacked records. Default: the column header's text, read from `TableHead`. */
  label?: React.ReactNode
}

type PartKind = 'caption' | 'head' | 'body' | 'foot' | 'row' | 'th' | 'td'

interface PartProps {
  part: PartKind
  props: object
  /** The scope the part was written in. */
  written: EmailScope
  children?: React.ReactNode
}

/**
 * A part read by its Table: Table expands its children, so a component of
 * your own that returns rows or cells works, and lays the parts out itself.
 * Never rendered: a part outside a Table is an error.
 */
function TablePart(props: PartProps): React.ReactNode {
  throw new Error(`@fairgarden/design email: a Table ${props.part} renders only inside <Table>.`)
}
markAsElement(TablePart)

function marker(part: PartKind, props: { children?: React.ReactNode }) {
  return (
    <TablePart part={part} props={props} written={emailScope(props)}>
      {props.children}
    </TablePart>
  )
}

/** The caption block above the table: label ("Table 2"), title (the children) and an optional scope note. */
export function TableCaption(props: TableCaptionProps) {
  return marker('caption', props)
}

/** The header row group; its last row carries the header rule. */
export function TableHead(props: TableHeadProps) {
  return marker('head', props)
}

/** The body row group. Row rules are hairlines; over 10 rows they follow the five-row cadence. */
export function TableBody(props: TableBodyProps) {
  return marker('body', props)
}

/** The total row group, opened by the `line-double-hair` total rule. */
export function TableFoot(props: TableFootProps) {
  return marker('foot', props)
}

/** A table row. */
export function TableRow(props: TableRowProps) {
  return marker('row', props)
}

/**
 * A header cell. In the head it is a column header (`type-label` caps,
 * bottom-aligned, aligned like its data; put units here, "Amount (USD)");
 * in the body or foot it is a row header (`type-body-ui` at weight 600).
 */
export function TableHeaderCell(props: TableHeaderCellProps) {
  return marker('th', props)
}

/** A data cell in `type-body-ui` with lining tabular figures. Never leave one blank: write "—" and define it in the notes. */
export function TableCell(props: TableCellProps) {
  return marker('td', props)
}

interface CellModel {
  header: boolean
  props: TableHeaderCellProps & TableCellProps
  content: React.ReactNode
  column: number
}

interface RowModel {
  props: TableRowProps
  cells: CellModel[]
}

interface GroupModel {
  kind: 'head' | 'body' | 'foot'
  props: TableBodyProps
  rows: RowModel[]
}

function parts(node: React.ReactNode, kinds: readonly PartKind[], out: React.ReactElement<PartProps>[] = []) {
  React.Children.forEach(node, (child) => {
    if (!React.isValidElement<PartProps>(child)) return
    if (child.type === TablePart) {
      if (kinds.includes(child.props.part)) out.push(child)
    } else {
      parts((child.props as { children?: React.ReactNode }).children, kinds, out)
    }
  })
  return out
}

/**
 * A part's `content` as its table in `scope` holds it: in an element with
 * the `dir` and `lang` it was written in where they aren't the table's,
 * since the element that said them is left behind. The cell itself keeps
 * its column's alignment.
 */
function carried(content: React.ReactNode, written: EmailScope, scope: EmailScope): React.ReactNode {
  return content == null || !writtenElsewhere(written, scope) ? content : <span {...ownAttributes(written, scope)}>{content}</span>
}

function readRows(node: React.ReactNode, scope: EmailScope): RowModel[] {
  return parts(node, ['row']).map((row) => {
    let column = 0
    const cells = parts(row.props.children, ['th', 'td']).map((cell) => {
      const { label, ...given } = cell.props.props as CellModel['props']
      const { written } = cell.props
      const props = label == null ? given : { ...given, label: carried(label, written, scope) }
      const model = { header: cell.props.part === 'th', props, content: carried(cell.props.children, written, scope), column }
      column += props.colSpan ?? 1
      return model
    })
    return { props: row.props.props as TableRowProps, cells }
  })
}

/*
 * Geometry (table.module.css), in px: cell padding by density
 * (--fgd-table-pad-*, tokens.css: --size-px-2-5 × --size-px-3, compact
 * --size-px-2 × --size-px-2-5) and the --role-rule row rule that replaces
 * the hairline when compact (--fgd-table-row-rule). The compact rows'
 * 32 px minimum (--fgd-table-row-min) never binds: the shortest, a
 * column header, is 32.25 px.
 */
interface Density {
  block: number
  inline: number
  rowRule: number
}
const densities: Record<'default' | 'compact', Density> = {
  default: { block: sizePx['2-5'], inline: sizePx[3], rowRule: 0 },
  compact: { block: sizePx[2], inline: sizePx['2-5'], rowRule: borderPx[1] },
}
/*
 * The frame (--border-size-2), the double hair's gap (--fgd-double-hair-gap),
 * the space below the caption and above the notes (--size-px-2-5), and
 * between their lines (--size-px-1).
 */
const frame = borderPx[2]
const doubleHairGap = 3
const captionSpace = sizePx['2-5']
const innerGap = sizePx[1]
const notesSpace = sizePx['2-5']
/** Stacked records: the row header's space below (--size-px-2), the cells' (--size-px-1). */
const stackHeaderSpace = sizePx[2]

const data = 'lining-nums tabular-nums'

/** React Email's Text with its 14/24 px and 16 px margins overridden. */
function margins(top: number, bottom = 0): React.CSSProperties {
  return { marginTop: px(top), marginRight: 0, marginBottom: px(bottom), marginLeft: 0 }
}

/** Light inline; dark, print and narrow in a class. */
function styled(scope: EmailScope, readers: Readers, paint: (read: Read) => React.CSSProperties, narrow?: React.CSSProperties) {
  const style = paint(readers.light)
  return { style, className: scope.styles.add({ light: style, dark: paint(readers.dark), print: paint(readers.print), narrow }) }
}

/**
 * The Table (§8.2) in email: the three-rule data table, a `--border-size-2`
 * `--primary12` frame above and below, a `--border-size-1` `--primary12`
 * header rule and hairline row rules, no verticals and no zebra [D83]; more
 * than 10 body rows take the five-row cadence; the total row opens on the
 * double hair. Numbers are right-aligned lining tabular figures. Colors
 * resolve where the table sits [D148].
 *
 * `fit` is real table markup (`caption`, `thead`, `tbody`, `tfoot`, `th
 * scope`). `stack` lays each row out as a record in layout tables, which
 * read in order; its leaders are those of SpecList (dotted borders, texts
 * that don't wrap). The total's double hair draws its first line on a row
 * of its own, 3 px tall; dotted rules are the client's dotted border, not
 * the web's round dots. A `fit` table wider than the column scrolls where
 * the client allows (`overflow-x`), as in the web's Scroll Area, and
 * widens the email elsewhere: keep it to columns that fit a phone (328 px,
 * 294 px in a field). Sorting, selection, interactive rows, the scroll
 * cue, pinned columns and optional columns are interactive and have no
 * email equivalent.
 *
 * In print (table.module.css) the full table prints at every width, its
 * head repeating on each page (its `thead`): a `stack` table carries its
 * `fit` table, hidden on screen, which prints in place of the records (so
 * its markup is there twice: keep a long table `fit`). Every rule prints
 * black, the frame at `--border-size-2`, the rest at `--border-size-1`
 * (0.75 pt).
 */
export function Table(props: TableProps) {
  const { strategy = 'stack', grid = false, density = 'default', onSolid = false, primary, secondary, notes, id, children } = props
  const scope = emailScope(props)
  const tree = expandEmail(children, scope)
  const readers = resolve(scope, componentNode(scope, { primary, secondary }))
  const { light, dark, print } = readers
  const pad = densities[density]

  const caption = parts(tree, ['caption'])[0]
  const groups: GroupModel[] = parts(tree, ['head', 'body', 'foot']).map((group) => ({
    kind: group.props.part as GroupModel['kind'],
    props: group.props.props as TableBodyProps,
    rows: readRows(group.props.children, scope),
  }))
  // Header labels by column, repeated in stacked records.
  const columnLabels: React.ReactNode[] = []
  for (const cell of groups.find((group) => group.kind === 'head')?.rows[0]?.cells ?? []) {
    for (let index = 0; index < (cell.props.colSpan ?? 1); index++) columnLabels.push(cell.content)
  }

  const ink = (read: Read) => read('--primary12')
  const type = (role: TypeRole, read: Read, weight?: number): React.CSSProperties => ({
    ...typeStyle(role, read),
    ...(weight ? { fontWeight: weight } : null),
    fontVariantNumeric: data,
  })

  const captionBlock = caption
    ? (() => {
        const { label, note } = caption.props.props as TableCaptionProps
        const lines = [
          label == null ? null : { role: 'data' as const, content: label },
          caption.props.children == null ? null : { role: 'subhead' as const, content: caption.props.children },
          note == null ? null : { role: 'caption' as const, content: note },
        ]
          .filter((line) => line != null)
          .map((line) => ({ ...line, content: carried(line.content, caption.props.written, scope) }))
        return lines.map((line, index) => {
          const { style, className } = styled(scope, readers, (read) => ({ ...typeStyle(line.role, read), color: ink(read) }), typeNarrow(line.role, readers.light))
          return (
            <Text key={index} className={className} style={{ ...style, ...margins(index > 0 ? innerGap : 0), textAlign: 'left' }}>
              {line.content}
            </Text>
          )
        })
      })()
    : null

  const notesBlock = notes == null ? null : <Notes notes={notes} scope={scope} readers={readers} />

  const frameStyle = (read: Read): React.CSSProperties => ({ borderTopColor: ink(read), borderBottomColor: ink(read), color: ink(read) })
  const frameClass = scope.styles.add({ light: frameStyle(light), dark: frameStyle(dark), print: frameStyle(print) })

  // The table; `copy`: the stacked table's print copy, captioned above it and hidden in Outlook on Windows.
  const fitTable = (copy: boolean) => (
    <table
      id={copy ? undefined : id}
      border={0}
      cellPadding={0}
      cellSpacing={0}
      width="100%"
      className={frameClass}
      style={{
        width: '100%',
        borderCollapse: 'separate',
        borderSpacing: 0,
        borderTopWidth: px(frame),
        borderTopStyle: 'solid',
        borderBottomWidth: px(frame),
        borderBottomStyle: 'solid',
        ...frameStyle(light),
        fontVariantNumeric: data,
        ...(copy ? outlookHidden : null),
      }}
    >
      {captionBlock && !copy ? (
        <caption style={{ captionSide: 'top', padding: `0 0 ${px(captionSpace)}`, textAlign: 'left' }}>{captionBlock}</caption>
      ) : null}
      {groups.map((group, groupIndex) => {
        const Group = group.kind === 'head' ? 'thead' : group.kind === 'foot' ? 'tfoot' : 'tbody'
        const cadence = group.kind === 'body' && !onSolid && (group.props.cadence ?? group.rows.length > 10)
        const rows = group.rows.map((row, rowIndex) => {
          const last = rowIndex === group.rows.length - 1
          const cells = row.cells.map((cell, cellIndex) => {
            const head = group.kind === 'head'
            const rowHeader = cell.header && !head
            const lead = cell.column === 0
            const role: TypeRole = head ? 'label' : 'bodyUi'
            const align: 'center' | 'right' | 'left' = grid && !rowHeader && !(head && lead) ? 'center' : cell.props.numeric ? 'right' : 'left'

            // The cell's rules (table.module.css: headerRule, row rules, cadence, onSolid, totalRule, grid).
            const edges: { top?: Edge; bottom?: Edge; left?: Edge } = {}
            let paddingBottom = pad.block
            if (head && last) edges.bottom = [borderPx[1], 'solid', ink]
            if (group.kind === 'body') {
              const rule = grid ? '--role-rule' : '--role-hairline'
              if (onSolid) {
                if (last) paddingBottom = pad.block + borderPx[1]
                else edges.bottom = [borderPx[1], 'dotted', (read) => read('--role-rule')]
              } else if (cadence) {
                if (!last) {
                  const fifth = (rowIndex + 1) % 5 === 0
                  edges.bottom = [borderPx[1], fifth ? 'solid' : 'dotted', (read) => read('--role-rule')]
                }
              } else {
                if (!last && pad.rowRule < borderPx[1]) edges.bottom = [borderPx[1] - pad.rowRule, 'solid', (read) => read(rule)]
                if (rowIndex > 0 && pad.rowRule > 0) edges.top = [pad.rowRule, 'solid', (read) => read('--role-rule')]
              }
            }
            // The total rule's second line; its first is the spacer row above.
            if (group.kind === 'foot' && rowIndex === 0) edges.top = [borderPx[1], 'solid', ink]
            if (grid && !lead) edges.left = [borderPx[1], 'solid', (read) => read('--role-rule')]

            const paint = (read: Read): React.CSSProperties => ({
              ...type(role, read, rowHeader ? 600 : undefined),
              color: read(row.props.inactive ? '--role-muted' : '--primary12'),
              ...(edges.top ? { borderTopColor: edges.top[2](read) } : null),
              ...(edges.bottom ? { borderBottomColor: edges.bottom[2](read) } : null),
              ...(edges.left ? { borderLeftColor: edges.left[2](read) } : null),
            })
            const { style, className } = styled(scope, readers, paint, typeNarrow(role, readers.light))
            const box: React.CSSProperties = {
              ...style,
              boxSizing: 'border-box',
              padding: `${px(pad.block)} ${px(pad.inline)} ${px(paddingBottom)}`,
              textAlign: align,
              verticalAlign: head ? 'bottom' : 'baseline',
              whiteSpace: head || cell.props.numeric ? 'nowrap' : undefined,
              overflowWrap: 'break-word',
              ...(edges.top ? { borderTopWidth: px(edges.top[0]), borderTopStyle: edges.top[1] } : null),
              ...(edges.bottom ? { borderBottomWidth: px(edges.bottom[0]), borderBottomStyle: edges.bottom[1] } : null),
              ...(edges.left ? { borderLeftWidth: px(edges.left[0]), borderLeftStyle: 'solid' } : null),
              ...(copy ? outlookHidden : null),
            }
            const attributes = {
              colSpan: cell.props.colSpan,
              rowSpan: cell.props.rowSpan,
              align,
              valign: head ? ('bottom' as const) : ('baseline' as const),
              className,
              style: box,
            }
            if (cell.header) {
              return (
                <th key={cellIndex} scope={cell.props.scope ?? (head ? 'col' : 'row')} {...attributes}>
                  {cell.content}
                </th>
              )
            }
            // The value in a span, as the web's cellValue.
            return (
              <td key={cellIndex} {...attributes}>
                <span>{cell.content}</span>
              </td>
            )
          })
          return <tr key={rowIndex}>{cells}</tr>
        })

        if (group.kind === 'foot' && group.rows[0]) {
          // line-double-hair: a --border-size-1 line, the --fgd-double-hair-gap, then the total row's own top edge.
          const spacer = (read: Read): React.CSSProperties => ({ borderTopColor: ink(read) })
          const verticals = (read: Read): React.CSSProperties => ({ borderLeftColor: read('--role-rule') })
          const spacerClass = scope.styles.add({ light: spacer(light), dark: spacer(dark), print: spacer(print) })
          const verticalClass = grid ? scope.styles.add({ light: verticals(light), dark: verticals(dark), print: verticals(print) }) : undefined
          rows.unshift(
            <tr key="double-hair" aria-hidden="true">
              {group.rows[0].cells.map((cell, index) => (
                <td
                  key={index}
                  colSpan={cell.props.colSpan}
                  height={doubleHairGap}
                  className={[spacerClass, cell.column > 0 ? verticalClass : undefined].filter(Boolean).join(' ')}
                  style={
                    {
                      height: px(doubleHairGap),
                      padding: 0,
                      fontSize: 0,
                      lineHeight: 0,
                      msoLineHeightRule: 'exactly',
                      borderTopWidth: px(borderPx[1]),
                      borderTopStyle: 'solid',
                      ...spacer(light),
                      ...(grid && cell.column > 0 ? { borderLeftWidth: px(borderPx[1]), borderLeftStyle: 'solid', ...verticals(light) } : null),
                      ...(copy ? outlookHidden : null),
                    } as React.CSSProperties
                  }
                >
                  &nbsp;
                </td>
              ))}
            </tr>
          )
        }
        return <Group key={groupIndex}>{rows}</Group>
      })}
    </table>
  )

  if (strategy === 'stack') {
    // The records on screen; in print, the table.
    const screenOnly = scope.styles.add({ light: {}, print: { display: 'none' } })
    return (
      <Section id={id} style={{ width: '100%' }}>
        {captionBlock ? <Section style={{ paddingBottom: px(captionSpace) }}>{captionBlock}</Section> : null}
        <div className={screenOnly}>
          <Stacked groups={groups} columnLabels={columnLabels} pad={pad} scope={scope} readers={readers} />
        </div>
        {printOnly(scope, { as: 'div', display: 'block', children: fitTable(true) })}
        {notesBlock ? <Section style={{ paddingTop: px(notesSpace) }}>{notesBlock}</Section> : null}
      </Section>
    )
  }

  return (
    <Section style={{ width: '100%' }}>
      {/* The Scroll Area's stand-in: a table wider than the column scrolls where the client allows it, else widens the email. */}
      <div style={{ width: '100%', overflowX: 'auto' }}>{fitTable(false)}</div>
      {notesBlock ? <Section style={{ paddingTop: px(notesSpace) }}>{notesBlock}</Section> : null}
    </Section>
  )
}

/** A cell edge: its width, style and ink. */
type Edge = [number, 'solid' | 'dotted', (read: Read) => string]

/** The light, dark and print readers the table's parts are painted through. */
interface Readers {
  light: Read
  dark: Read
  print: Read
}

interface ResolvedProps {
  scope: EmailScope
  readers: Readers
}

/**
 * Stacked records (table.module.css, strategy `stack` under 768 px): each
 * row a block between --role-rule rules, its row header in the
 * type-itemhead tokens, then a leader line of header → value per cell; the
 * body opens on the --border-size-2 frame line, the foot on a
 * --border-size-1 --primary12 rule, and the frame closes the table.
 */
function Stacked(props: ResolvedProps & { groups: GroupModel[]; columnLabels: React.ReactNode[]; pad: Density }) {
  const { groups, columnLabels, pad, scope, readers } = props
  const { light, dark, print } = readers
  const ink = (read: Read) => read('--primary12')
  const records: React.ReactNode[] = []

  for (const group of groups) {
    if (group.kind === 'head') continue
    group.rows.forEach((row, rowIndex) => {
      const color = (read: Read) => read(row.props.inactive ? '--role-muted' : '--primary12')
      const edges = (read: Read): React.CSSProperties => ({
        ...(rowIndex === 0 ? { borderTopColor: ink(read) } : null),
        borderBottomColor: read('--role-rule'),
      })
      const { style, className } = styled(scope, readers, edges)
      const lastBody = group.kind === 'body' && rowIndex === group.rows.length - 1
      const top = rowIndex === 0 ? (group.kind === 'body' ? frame : borderPx[1]) : 0

      const content: React.ReactNode[] = []
      let previousCell = false
      row.cells.forEach((cell, index) => {
        if (cell.header) {
          // The row header restates type-itemhead's tokens; it keeps the table's data numerals.
          const header = styled(scope, readers, (read) => ({ ...typeStyle('itemhead', read), color: color(read), fontVariantNumeric: data }), typeNarrow('itemhead', readers.light))
          content.push(
            <Row key={index}>
              <Column className={header.className} style={{ ...header.style, padding: `0 0 ${px(stackHeaderSpace)}`, textAlign: 'left' }}>
                {cell.content}
              </Column>
            </Row>
          )
          previousCell = false
          return
        }
        const labelText = cell.props.label ?? columnLabels[cell.column]
        const label = styled(scope, readers, (read) => ({ ...typeStyle('label', read), color: color(read), fontVariantNumeric: data }), typeNarrow('label', readers.light))
        const value = styled(scope, readers, (read) => ({ ...typeStyle('bodyUi', read), color: color(read), fontVariantNumeric: data }), typeNarrow('bodyUi', readers.light))
        // A pair too long for one line stacks, label over value, where it doesn't fit: the web's flex row
        // wraps its texts around the leader, which a table can't.
        const fit = fits(labelText == null ? undefined : { content: labelText, role: 'label' }, { content: cell.content, role: 'bodyUi' })
        const line = (
          <LeaderLine
            key={index}
            scope={scope}
            label={labelText == null ? undefined : { content: labelText, ...label }}
            value={{ content: cell.content, ...value }}
            ink={{ light: light('--role-rule'), dark: dark('--role-rule'), print: print('--role-rule') }}
            stack={fit === true ? undefined : fit === 'wide' ? true : 'always'}
          />
        )
        content.push(
          previousCell ? (
            <Section key={index} style={{ paddingTop: px(innerGap) }}>
              {line}
            </Section>
          ) : (
            line
          )
        )
        previousCell = true
      })

      records.push(
        <Row key={`${group.kind}-${records.length}`} style={{ width: '100%' }}>
          <Column
            className={className}
            style={{
              padding: `${px(pad.block)} 0`,
              ...style,
              borderTopWidth: px(top),
              borderTopStyle: 'solid',
              borderBottomWidth: lastBody ? 0 : px(borderPx[1]),
              borderBottomStyle: 'solid',
            }}
          >
            {content}
          </Column>
        </Row>
      )
    })
  }

  const frameStyle = (read: Read): React.CSSProperties => ({ borderTopColor: ink(read) })
  return (
    <>
      {records}
      <Hr
        className={scope.styles.add({ light: frameStyle(light), dark: frameStyle(dark), print: frameStyle(print) })}
        style={{ width: '100%', height: 0, margin: 0, border: 'none', borderTop: `${px(frame)} solid ${frameStyle(light).borderTopColor}` }}
      />
    </>
  )
}

/** The notes block (table.module.css `.notes`): type-small in --primary12, a --size-px-1 gap between lines. */
function Notes(props: ResolvedProps & { notes: React.ReactNode }) {
  const { notes, scope, readers } = props
  const { style, className } = styled(scope, readers, (read) => ({ ...typeStyle('small', read), color: read('--primary12') }), typeNarrow('small', readers.light))
  const items: React.ReactNode[] = []
  const collect = (node: React.ReactNode) =>
    React.Children.forEach(node, (child) => {
      if (child == null || typeof child === 'boolean' || child === '') return
      if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment) collect(child.props.children)
      else items.push(child)
    })
  collect(notes)

  return (
    <>
      {items.map((item, index) => {
        // A note line is a `p`: the reset's wrapping.
        const spacing = { ...margins(index > 0 ? innerGap : 0), textWrap: 'pretty', overflowWrap: 'break-word' } as React.CSSProperties
        if (typeof item === 'string' || typeof item === 'number' || (React.isValidElement<{ children?: React.ReactNode }>(item) && item.type === 'p')) {
          return (
            <Text key={index} className={className} style={{ ...style, ...spacing }}>
              {React.isValidElement<{ children?: React.ReactNode }>(item) ? item.props.children : item}
            </Text>
          )
        }
        return (
          <div key={index} className={className} style={{ ...style, ...spacing }}>
            {item}
          </div>
        )
      })}
    </>
  )
}
