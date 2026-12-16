/*
 * How Email hands its components their scope without React context: it
 * expands the tree below it before React renders it, as React Email's own
 * Tailwind component does. Each function component is called directly with
 * a fresh props object, which is registered with the scope it sits in, and
 * its output is expanded in turn; a Ground marks the subtree that takes its
 * nested scope with ScopeChildren, and an element with a `dir` or a `lang`
 * of its own turns the scope of what it holds. Elements React Email marks as its own
 * (Section, Text, Button …) and host elements keep their type and have
 * their children expanded.
 *
 * As with Tailwind, a component inside an Email can't use hooks, and can't
 * be async: it is called outside React's render.
 */
import * as React from 'react'

import { groundEmailScope, rootEmailScope, turnedScope, type EmailScope } from './scope'

const scopes = new WeakMap<object, EmailScope>()

/** React Email's mark on its own components (`markAsElement`). */
const reactEmailElement = Symbol.for('react-email.element')

/**
 * The scope an email component was called in by Email. Outside an Email (a
 * component rendered on its own) it is the `paper` page ground, light and
 * dark, whose rules go nowhere: the inline light style still paints.
 */
export function emailScope(props: object): EmailScope {
  return scopes.get(props) ?? groundEmailScope(rootEmailScope(), { preset: 'paper' }).scope
}

interface ScopeChildrenProps {
  scope: EmailScope
  children?: React.ReactNode
}

/** Marks `children` as sitting in `scope` (a Ground's nested scope). */
export function ScopeChildren(props: ScopeChildrenProps): React.ReactNode {
  return props.children
}

type AnyProps = Record<string, unknown> & { children?: React.ReactNode; dir?: unknown; lang?: unknown }

/**
 * Whether `error` is what a hook throws when called outside React's render:
 * React's "Invalid hook call", a null dispatcher ("reading 'useState'"), or
 * a hook missing from the react-server build ("useState is not a function").
 */
function hookFailure(error: unknown): boolean {
  const message = error instanceof Error ? error.message : ''
  return /Invalid hook call|reading '(use[A-Z]\w*|readContext)'|\buse[A-Z]\w*\)? is not a function/.test(message)
}

function call(type: unknown, props: AnyProps, scope: EmailScope, name: string): React.ReactNode {
  const fresh = { ...props }
  scopes.set(fresh, scope)
  let output: unknown
  try {
    output =
      typeof type === 'function'
        ? (type as (props: AnyProps) => unknown)(fresh)
        : (type as { render: (props: AnyProps, ref: unknown) => unknown }).render(fresh, null)
  } catch (error) {
    // Only a hook or context failure is about being called outside React; anything else is the component's own.
    if (!hookFailure(error)) throw error
    throw new Error(
      `@fairgarden/design email: <Email> expands the components inside it by calling them, as React Email's Tailwind does, ` +
        `so <${name}> can't use hooks. Pass it data as props instead.`,
      { cause: error }
    )
  }
  if (output instanceof Promise) {
    throw new Error(`@fairgarden/design email: <${name}> is async; components inside <Email> must render synchronously.`)
  }
  return expandEmail(output as React.ReactNode, scope)
}

function expandElement(child: React.ReactNode, scope: EmailScope): React.ReactNode {
  if (!React.isValidElement<AnyProps>(child)) return child
  const { type, props } = child

  if (type === ScopeChildren) {
    return expandEmail(props.children, (props as unknown as ScopeChildrenProps).scope)
  }
  const exotic = typeof type === 'object' && type !== null ? (type as unknown as Record<PropertyKey, unknown>) : null
  const name =
    (typeof type === 'function' ? (type as { displayName?: string }).displayName || type.name : undefined) ??
    // eslint-disable-next-line design/no-baked-text -- names the component in errors
    (typeof exotic?.displayName === 'string' ? exotic.displayName : 'Component')

  const ownElement = (typeof type === 'function' || exotic) && reactEmailElement in (type as object)
  const classComponent = typeof type === 'function' && (type as { prototype?: { isReactComponent?: unknown } }).prototype?.isReactComponent
  if (typeof type === 'function' && !ownElement && !classComponent) return call(type, props, scope, name)
  if (exotic && !ownElement && typeof exotic.render === 'function') return call(exotic, props, scope, name)
  if (exotic && !ownElement && exotic.type != null) {
    // memo(): expand the wrapped component.
    return expandElement(React.createElement(exotic.type as React.ElementType, props), scope)
  }

  // Host elements, fragments and React Email's own components: expand the children.
  const children = props.children
  if (children == null || typeof children === 'string' || typeof children === 'number') return child
  return React.cloneElement(child, undefined, expandEmail(children, turnedScope(scope, props)))
}

/** Expands `node` in `scope`: every component below is called with its scope registered. */
export function expandEmail(node: React.ReactNode, scope: EmailScope): React.ReactNode {
  const expanded = React.Children.map(node, (child) => expandElement(child, scope))
  return expanded == null ? null : expanded.length === 1 ? expanded[0] : expanded
}

/** Whether a node's own children include words (a string or number), not only elements. */
function holdsText(node: React.ReactNode) {
  return React.Children.toArray(node).some((child) => (typeof child === 'string' && child.trim() !== '') || typeof child === 'number')
}

/**
 * The items a layout lays out (Stack's rows, Columns' columns): `children`
 * expanded, with fragments flattened and empty children dropped, so a
 * component of your own that returns several elements gives several items,
 * as its elements are several children of a flex or grid box on the web.
 * With `inline` (a List's items), a fragment that holds words stays one
 * item, as an `li`'s inline content does.
 */
export function expandItems(children: React.ReactNode, scope: EmailScope, options: { inline?: boolean } = {}): React.ReactNode[] {
  const items: React.ReactNode[] = []
  const collect = (node: React.ReactNode) => {
    React.Children.forEach(node, (child) => {
      if (child == null || typeof child === 'boolean' || child === '') return
      if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment) {
        // An inline item (a List's) written as a fragment with words in it is one item: words and a Link make a line, not three.
        if (options.inline && holdsText(child.props.children)) items.push(child)
        else collect(child.props.children)
      } else {
        items.push(child)
      }
    })
  }
  collect(expandEmail(children, scope))
  return items
}
