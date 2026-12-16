'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { Button } from '../../actions/button'
import { Icon } from '../../foundations/icon'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { say, type Words } from '../../utils/words'
import styles from './sortable-list.module.css'

/*
 * Sortable List (§8.16) [D230]: a list a person puts in order: a meeting's
 * agenda, a ballot's choices, a page's sections. Each row moves by its Move
 * up and Move down buttons, from the keyboard and on a phone, or by its drag
 * handle under a pointer; each move is said once, politely, and focus stays
 * with the row moved.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: sortable-list.module.css; CVA function `sortableList`.
 * - Axes: `primary`, `secondary` → scales module classes. Defaults: none.
 * - States: `data-dragging` on the row carried → the dotted edge (a row in
 *   transit, §4); `data-drop` before | after on the row under it → a
 *   --border-size-2-25 --primary12 line on that side; the buttons own theirs.
 * - Parts: base, item, handle, content, moves, announcer.
 */
export const sortableList = cva(styles.base, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type Variants = VariantProps<typeof sortableList>

/** Props for SortableList: the items, how each shows and is named, the reorder handler, and the words. */
export type SortableListProps<Item> = {
  /** The list's accessible name: "Agenda". */
  label: string
  /** The items, in order. */
  items: readonly Item[]
  /** Each item's stable key. */
  getKey: (item: Item) => string
  /** Each item's name, for the buttons and the announcement: "Treasurer's report". */
  getLabel: (item: Item) => string
  /** The row's content. */
  renderItem: (item: Item, index: number) => React.ReactNode
  /** Called with the items in their new order. */
  onReorder: (items: Item[]) => void
  /** The Move up button's name: "Move Treasurer's report up", from a function given the item's name. */
  moveUpLabel: Words<[item: string]>
  /** The Move down button's name. */
  moveDownLabel: Words<[item: string]>
  /** Said after a move: "Treasurer's report, 2 of 5", from a function given the name, the position and the count. */
  movedText: Words<[item: string, position: number, count: number]>
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: Variants['primary']
  /** Secondary Radix scale. Never defaulted. */
  secondary?: Variants['secondary']
  className?: string
}

function move<Item>(items: readonly Item[], from: number, to: number): Item[] {
  const next = [...items]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

/** A list put in order by buttons or by dragging (§8.16). */
export function SortableList<Item>(props: SortableListProps<Item>) {
  const { label, items, getKey, getLabel, renderItem, onReorder, moveUpLabel, moveDownLabel, movedText, primary, secondary, className } = props
  const scope = useScopeAttributes()
  const [announcement, setAnnouncement] = React.useState<React.ReactNode>(null)
  const [grabbed, setGrabbed] = React.useState<string | null>(null)
  const [dragging, setDragging] = React.useState<string | null>(null)
  const [drop, setDrop] = React.useState<{ key: string; side: 'before' | 'after' } | null>(null)
  const buttons = React.useRef(new Map<string, HTMLButtonElement>())
  const refocus = React.useRef<string | null>(null)

  // After a move, focus stays on the moved row's button, or its other one at an end.
  React.useEffect(() => {
    if (refocus.current == null) return
    const target = buttons.current.get(refocus.current)
    const [key, way] = refocus.current.split('\u0000')
    refocus.current = null
    if (target && !target.disabled) target.focus()
    else buttons.current.get(`${key}\u0000${way === 'up' ? 'down' : 'up'}`)?.focus()
  })

  const reorder = (from: number, to: number, focusWay?: 'up' | 'down') => {
    if (to < 0 || to >= items.length || from === to) return
    const next = move(items, from, to)
    const item = items[from]
    if (focusWay) refocus.current = `${getKey(item)}\u0000${focusWay}`
    onReorder(next)
    setAnnouncement(say(movedText, getLabel(item), to + 1, items.length))
  }

  return (
    <div {...scope} className={sortableList({ primary, secondary, className })}>
      <ol className={styles.list} aria-label={label}>
        {items.map((item, index) => {
          const key = getKey(item)
          const name = getLabel(item)
          return (
            <li
              key={key}
              className={styles.item}
              draggable={grabbed === key}
              data-dragging={dragging === key ? '' : undefined}
              data-drop={drop?.key === key ? drop.side : undefined}
              onDragStart={(event) => {
                setDragging(key)
                event.dataTransfer.effectAllowed = 'move'
                event.dataTransfer.setData('text/plain', name)
              }}
              onDragOver={(event) => {
                if (dragging == null) return
                event.preventDefault()
                const box = event.currentTarget.getBoundingClientRect()
                setDrop({ key, side: event.clientY < box.top + box.height / 2 ? 'before' : 'after' })
              }}
              onDrop={(event) => {
                event.preventDefault()
                const from = items.findIndex((candidate) => getKey(candidate) === dragging)
                if (from >= 0 && drop) {
                  let to = index + (drop.side === 'after' ? 1 : 0)
                  if (from < to) to -= 1
                  reorder(from, to)
                }
                setDrop(null)
              }}
              onDragEnd={() => {
                setDragging(null)
                setGrabbed(null)
                setDrop(null)
              }}
            >
              <span
                className={styles.handle}
                aria-hidden="true"
                onPointerDown={() => setGrabbed(key)}
                onPointerUp={() => setGrabbed(null)}
              >
                <Icon name="drag_indicator" size="tag" />
              </span>
              <div className={styles.content}>{renderItem(item, index)}</div>
              <div className={styles.moves}>
                <Button
                  ref={(node: HTMLButtonElement | null) => {
                    const id = `${key}\u0000up`
                    if (node) buttons.current.set(id, node)
                    else buttons.current.delete(id)
                  }}
                  iconOnly
                  variant="outline"
                  size="sm"
                  icon="arrow_upward"
                  disabled={index === 0}
                  onClick={() => reorder(index, index - 1, 'up')}
                >
                  {say(moveUpLabel, name)}
                </Button>
                <Button
                  ref={(node: HTMLButtonElement | null) => {
                    const id = `${key}\u0000down`
                    if (node) buttons.current.set(id, node)
                    else buttons.current.delete(id)
                  }}
                  iconOnly
                  variant="outline"
                  size="sm"
                  icon="arrow_downward"
                  disabled={index === items.length - 1}
                  onClick={() => reorder(index, index + 1, 'down')}
                >
                  {say(moveDownLabel, name)}
                </Button>
              </div>
            </li>
          )
        })}
      </ol>
      <p className={styles.announcer} role="status">
        {announcement}
      </p>
    </div>
  )
}
