import * as React from 'react'
import { Column, Heading, Row, Section } from 'react-email'

import { emailScope, expandItems, ScopeChildren } from '../../utils/email/expand'
import { Paragraph as Text } from '../../utils/email/paragraph'
import { componentNode, resolve, type EmailScope, type Read } from '../../utils/email/scope'
import { borderPx, px, sizePx } from '../../utils/email/tokens'
import { typeNarrow, typeStyle, type TypeRole } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { CardTitleLink, type CardTitleLinkProps } from '../card'

/*
 * Ruled Index Rows (§12.11) in email: the listing's kinds, rules and type
 * as tables. IndexRows hands its parts its own scope, with its kind, since
 * email components have no context; the parts read the kind from it.
 *
 * Geometry restates index-rows.module.css at the email's widths, where the
 * container is always under 768 px (an event's date sits above its title)
 * and under 1024 px (an article's meta stays under its title): the row's
 * padding (--index-rows-pad: --size-px-2-5 ranked and related,
 * --size-px-3 article and event), the key → text gap (--index-rows-gap:
 * --size-px-2 related, else --size-px-3), the --size-px-1 gap between the
 * text column's parts, the dek's --size-px-1 margin, the header's
 * --size-px-3 and the footer's --size-px-5. The reading measure (66ch)
 * never binds in the email's column.
 */

/** The four listing builds (§12.11). */
export type IndexRowsKind = 'ranked' | 'related' | 'event' | 'article'

/** The kind of the IndexRows each part sits in, by the chain of the scope IndexRows hands its parts. */
const modules = new WeakMap<EmailScope['chain'], IndexRowsKind>()

/** The kind a part sits in; `article` outside an IndexRows, as on the web. */
function kindOf(props: object): IndexRowsKind {
  return modules.get(emailScope(props).chain) ?? 'article'
}

const textGap = sizePx[1]
const headerSpace = sizePx[3]
const footerSpace = sizePx[5]
const thumbSize = 72 // --fgd-size-thumb
/**
 * The ranked key column, 2.5ch of the row's font (the root's: the UI face
 * at 16 px), in px: Figtree's 0 is 0.625 em wide. In px, as the attribute
 * Outlook on Windows reads, and so the column doesn't follow a fallback
 * face's 0.
 */
const rankWidth = 25

function pad(kind: IndexRowsKind): number {
  return kind === 'ranked' || kind === 'related' ? sizePx['2-5'] : sizePx[3]
}

function gap(kind: IndexRowsKind): number {
  return kind === 'related' ? sizePx[2] : sizePx[3]
}

/** The light, dark and print readers a part is painted through. */
interface Readers {
  light: Read
  dark: Read
  print: Read
}

/** A row's table: its cells keep their own edges (the email's tables collapse theirs), so each is as tall as the web's. */
const row: React.CSSProperties = { width: '100%', borderCollapse: 'separate' }

/** One element's light style (inline) and its class: dark, print and narrow. */
function part(scope: EmailScope, readers: Readers, paint: (read: Read) => React.CSSProperties, narrow?: React.CSSProperties, print?: React.CSSProperties) {
  const style = paint(readers.light)
  return {
    style,
    className: scope.styles.add({ light: style, dark: paint(readers.dark), print: { ...paint(readers.print), ...print }, narrow }),
  }
}

/** reset.css: headings balance their lines, paragraphs avoid a lone last word; long words break. */
const balanced = { textWrap: 'balance', overflowWrap: 'break-word' } as React.CSSProperties
const pretty = { textWrap: 'pretty', overflowWrap: 'break-word' } as React.CSSProperties

/** Props for IndexRows: the kind, the color axes and the parts. */
export interface IndexRowsProps {
  /**
   * Required. `ranked`: a muted rank numeral column, labels with counts,
   * hairline rules. `related`: a thumbnail left of each title, hairline
   * rules. `event`: a mono date key above each title, `--role-rule` rules.
   * `article`: serif titles, a caps meta line, optional deks, hairline
   * dividers.
   */
  kind: IndexRowsKind
  /** Primary Radix scale: titles, keys and rules. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: the title links' hover underline (`--role-accent`). Never defaulted. */
  secondary?: RadixScale
  id?: string
  /** An optional `IndexRowsHeader`, the `IndexRowsList` and an optional `IndexRowsFooter`. */
  children?: React.ReactNode
}

/**
 * The index module (§12.11) in email: many same-kind items, each a row of
 * a heading link and its meta, separated by `--border-size-1` rules
 * (`--role-hairline`, `--role-rule` for events), never boxed; numbers and
 * dates in tabular figures. An optional `IndexRowsHeader` (a §11.8 section
 * header), the `IndexRowsList` of `IndexRow`s and an optional
 * `IndexRowsFooter` (a standalone "See all" Link, whose words are yours).
 * Colors resolve in the module's own scope [D148].
 *
 * What email can't do: the title link's hit area is the title only (the
 * web stretches it over the row), with no focus ring; there is no current
 * row bar (`aria-current`) or visited mark (`index`), an email having no
 * current page and no visited state to style; event rows don't expand
 * (`IndexRowDisclosure`): give their details on the page the title links
 * to. The header holds no Tabs. The list is a `div` of role `list`, its
 * rows `listitem`s, ranked or not (the web's `ol` or `ul`), and the web's
 * `render` is not taken.
 *
 * In print (index-rows.module.css) rows never split and the header stays
 * with the first row; thumbnails drop, so related titles move to the edge;
 * event rows set the date in a left column (3 of 12) beside a
 * `--role-rule` column rule; rules and keys print black, each title link
 * with its URL.
 */
export function IndexRows(props: IndexRowsProps) {
  const { kind, primary, secondary, id, children } = props
  const scope = emailScope(props)
  // The module: its scope attributes and scales; its parts resolve below them.
  const module: EmailScope = { ...scope, chain: [...scope.chain, componentNode(scope, { primary, secondary })] }
  modules.set(module.chain, kind)
  const readers = resolve(module)
  const ink = part(scope, readers, (read) => ({ color: read('--primary12') }))
  return (
    <div id={id} className={ink.className} style={{ ...ink.style, width: '100%' }}>
      <ScopeChildren scope={module}>{children}</ScopeChildren>
    </div>
  )
}

/** Props for IndexRowsHeader: the header's content. */
export interface IndexRowsHeaderProps {
  /** A `SectionHeader` (the §11.8 eyebrow and hairline), or a heading `Text`. */
  children?: React.ReactNode
}

/** The module's header, `--size-px-3` above the first row; stays with it in print. Holds no Tabs in email. */
export function IndexRowsHeader(props: IndexRowsHeaderProps) {
  const scope = emailScope(props)
  const keep = scope.styles.add({ light: {}, print: { breakAfter: 'avoid', pageBreakAfter: 'avoid' } })
  return (
    <Section className={keep} style={{ paddingBottom: px(headerSpace) }}>
      {props.children}
    </Section>
  )
}

/** Props for IndexRowsList: its rows. */
export interface IndexRowsListProps {
  /** `IndexRow`s. */
  children?: React.ReactNode
}

/** The rows: a list (role `list`), each row a `listitem`. */
export function IndexRowsList(props: IndexRowsListProps) {
  return <div role="list">{props.children}</div>
}

/** Props for IndexRow: the key column content and the text column. */
export interface IndexRowProps {
  /** Ranked rows: the rank numeral, with no period ("1", "2" …); `--role-muted`, tabular, right-aligned in a 2.5ch column. */
  rank?: React.ReactNode
  /** Event rows: the date key, e.g. `<time dateTime="2027-01-17">17 / 01</time>`, in `type-data`, above the title. */
  date?: React.ReactNode
  /**
   * Related rows: the thumbnail, an email `Image` 72 × 72 with `radius="frame"`
   * and an empty `alt` (the title names it), `--size-px-2` left of the
   * title. With images blocked its box holds the row; dropped in print.
   */
  thumb?: React.ReactNode
  /** The text column: `IndexRowTitle`, then `IndexRowMeta` and `IndexRowDek`. */
  children?: React.ReactNode
}

/**
 * One row: an optional key column (`rank`, `date` or `thumb`) and the text
 * column, its parts `--size-px-1` apart. The row rule runs under the text
 * column to the module edge, never under the key column. Rows never split
 * in print.
 */
export function IndexRow(props: IndexRowProps) {
  const { rank, date, thumb, children } = props
  const scope = emailScope(props)
  const kind = kindOf(props)
  const readers = resolve(scope)
  const space = pad(kind)
  const items = expandItems(children, scope)
  const text = items.map((item, index) =>
    index === 0 ? (
      item
    ) : (
      <Section key={index} style={{ paddingTop: px(textGap) }}>
        {item}
      </Section>
    )
  )

  const ruleInk = kind === 'event' ? '--role-rule' : '--role-hairline'
  const keyed = kind === 'event' && date != null
  // The text column carries the row rule; an event's, in print, the column rule too.
  const rule = part(
    scope,
    readers,
    (read) => ({ borderBottomColor: read(ruleInk), ...(keyed ? { borderLeftColor: read(ruleInk) } : null) }),
    undefined,
    keyed ? { paddingTop: px(space), paddingLeft: px(sizePx[3]), borderLeftWidth: px(borderPx[1]), borderLeftStyle: 'solid' } : undefined
  )
  const textColumn = (
    <Column
      className={rule.className}
      valign="top"
      style={{
        padding: `${px(keyed ? textGap : space)} 0 ${px(space)}`,
        borderBottomWidth: px(borderPx[1]),
        borderBottomStyle: 'solid',
        ...rule.style,
        verticalAlign: 'top',
      }}
    >
      {text}
    </Column>
  )

  // In print an event row sets its date in a 3-of-12 column, --index-rows-gap from the text.
  const listItem = scope.styles.add({
    light: {},
    print: {
      breakInside: 'avoid',
      pageBreakInside: 'avoid',
      ...(keyed ? { display: 'grid', gridTemplateColumns: 'minmax(0, 3fr) minmax(0, 9fr)', columnGap: px(gap(kind)) } : null),
    },
  })

  if (keyed) {
    const key = part(
      scope,
      readers,
      (read) => ({ ...typeStyle('data', read), color: read('--primary12') }),
      typeNarrow('data', readers.light),
      { paddingBottom: px(space) }
    )
    return (
      <div role="listitem" className={listItem}>
        <Row style={row}>
          <Column className={key.className} style={{ ...key.style, padding: `${px(space)} 0 0`, whiteSpace: 'nowrap', textAlign: 'left', verticalAlign: 'top' }}>
            {date}
          </Column>
        </Row>
        <Row style={row}>{textColumn}</Row>
      </div>
    )
  }

  const keyColumn =
    kind === 'ranked' && rank != null
      ? (() => {
          const key = part(
            scope,
            readers,
            (read) => ({ ...typeStyle('bodyUi', read, true), color: read('--role-muted'), fontVariantNumeric: 'lining-nums tabular-nums' }),
            typeNarrow('bodyUi', readers.light)
          )
          return (
            <Column
              width={rankWidth}
              className={key.className}
              style={{ ...key.style, width: px(rankWidth), padding: `${px(space)} 0`, textAlign: 'right', verticalAlign: 'top', whiteSpace: 'nowrap' }}
            >
              {rank}
            </Column>
          )
        })()
      : kind === 'related' && thumb != null
        ? (() => {
            const dropped = scope.styles.add({ light: {}, print: { display: 'none' } })
            return (
              <Column width={thumbSize} className={dropped} style={{ width: px(thumbSize), padding: `${px(space)} 0`, verticalAlign: 'top', fontSize: 0, lineHeight: 0 }}>
                {thumb}
              </Column>
            )
          })()
        : null
  // The gutter drops with a dropped thumbnail.
  const gutter =
    keyColumn === null ? null : (
      <Column
        width={gap(kind)}
        className={kind === 'related' ? scope.styles.add({ light: {}, print: { display: 'none' } }) : undefined}
        style={{ width: px(gap(kind)), padding: 0, fontSize: 0, lineHeight: 0 }}
      >
        &nbsp;
      </Column>
    )

  return (
    <div role="listitem" className={listItem}>
      <Row style={row}>
        {keyColumn}
        {gutter}
        {textColumn}
      </Row>
    </div>
  )
}

type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

/** Props for IndexRowTitle: the heading's element and its content. */
export interface IndexRowTitleProps {
  /** The element instead of the `<h3>`: `h2` to fit the outline, or `p`. */
  as?: HeadingTag | 'p'
  /** The web's way to name the element (`<h2 />`); only its tag is used. Prefer `as`. */
  render?: React.ReactElement
  /** An `IndexRowTitleLink`, then an `IndexRowCount` in ranked lists. */
  children?: React.ReactNode
}

/**
 * The row's title in `--primary12`: `type-itemhead` for article and event
 * rows, `type-body-ui` at `--font-weight-6` for ranked and related rows.
 * Renders `<h3>`.
 */
export function IndexRowTitle(props: IndexRowTitleProps) {
  const { as, render, children } = props
  const scope = emailScope(props)
  const kind = kindOf(props)
  const ui = kind === 'ranked' || kind === 'related'
  const role: TypeRole = ui ? 'bodyUi' : 'itemhead'
  const readers = resolve(scope)
  const title = part(scope, readers, (read) => ({ ...typeStyle(role, read), ...(ui ? { fontWeight: 600 } : null), color: read('--primary12') }), typeNarrow(role, readers.light))
  const tag = as ?? (typeof render?.type === 'string' ? render.type : 'h3')
  const style = { ...title.style, margin: 0 }
  if (tag === 'p') {
    return (
      <Text className={title.className} style={{ ...style, ...pretty }}>
        {children}
      </Text>
    )
  }
  return (
    <Heading as={(/^h[1-6]$/.test(tag) ? tag : 'h3') as HeadingTag} className={title.className} style={{ ...style, ...balanced }}>
      {children}
    </Heading>
  )
}

/** Props for IndexRowTitleLink: the anchor and the color axes of the web title Link. */
export type IndexRowTitleLinkProps = CardTitleLinkProps

/**
 * The row's one link, inside `IndexRowTitle`: a §9.3 title Link. No rest
 * underline; hover takes `--role-link-hover`, and the `--role-accent`
 * underline where that ink is `--primary12`, where the client supports
 * hover. Its hit area is the title only. In print it is followed by its
 * URL. The web's `aria-current` bar and `index` visited mark are left out.
 */
export function IndexRowTitleLink(props: IndexRowTitleLinkProps) {
  return <CardTitleLink {...props} />
}

/** Props for IndexRowCount: the count. */
export interface IndexRowCountProps {
  /** The count in parentheses: "(29)". */
  children?: React.ReactNode
}

/** The ranked label's count, "(29)": `type-body-ui` in `--role-muted` (one weight lighter in dark scopes), `--size-px-1` after the title. */
export function IndexRowCount(props: IndexRowCountProps) {
  const scope = emailScope(props)
  const readers = resolve(scope)
  const count = part(scope, readers, (read) => ({ ...typeStyle('bodyUi', read, true), color: read('--role-muted') }), typeNarrow('bodyUi', readers.light))
  return (
    // An inline block, as the web's: with no space before it, it could not take the next line otherwise.
    <span className={count.className} style={{ ...count.style, display: 'inline-block', marginLeft: px(sizePx[1]) }}>
      {props.children}
    </span>
  )
}

/** Props for IndexRowMeta: the meta line. */
export interface IndexRowMetaProps {
  /** Date, format, place, joined by " · ". Past rows say "Past" here; never dim them. */
  children?: React.ReactNode
}

/**
 * The meta line in `--role-muted` (one weight lighter in dark scopes
 * [D170]): `type-label` caps for article rows, `type-caption` otherwise.
 */
export function IndexRowMeta(props: IndexRowMetaProps) {
  const scope = emailScope(props)
  const role: TypeRole = kindOf(props) === 'article' ? 'label' : 'caption'
  const readers = resolve(scope)
  const meta = part(scope, readers, (read) => ({ ...typeStyle(role, read, true), color: read('--role-muted') }), typeNarrow(role, readers.light))
  return (
    <Text className={meta.className} style={{ ...meta.style, ...pretty, margin: 0 }}>
      {props.children}
    </Text>
  )
}

/** Props for IndexRowDek: the dek. */
export interface IndexRowDekProps {
  children?: React.ReactNode
}

/** An optional one- or two-line dek under an article title: `type-body-ui` in `--primary12`, `--size-px-1` further down. */
export function IndexRowDek(props: IndexRowDekProps) {
  const scope = emailScope(props)
  const readers = resolve(scope)
  const dek = part(scope, readers, (read) => ({ ...typeStyle('bodyUi', read), color: read('--primary12') }), typeNarrow('bodyUi', readers.light))
  return (
    <Text className={dek.className} style={{ ...dek.style, ...pretty, marginTop: px(textGap), marginRight: 0, marginBottom: 0, marginLeft: 0 }}>
      {props.children}
    </Text>
  )
}

/** Props for IndexRowsFooter: its link. */
export interface IndexRowsFooterProps {
  /** A standalone email `Link` ("See all events"): its words are yours, there is no default. */
  children?: React.ReactNode
}

/** The module footer, `--size-px-5` below the last row: a standalone Link, which prints its URL. */
export function IndexRowsFooter(props: IndexRowsFooterProps) {
  return <Section style={{ paddingTop: px(footerSpace) }}>{props.children}</Section>
}
