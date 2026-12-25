import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import postcss from 'postcss'

/*
 * A component that styles a Button inside it sets some of what the Button's
 * own classes set. In the same layer, at the same specificity, the stylesheet
 * that loads last wins, and which that is depends on the page. So it says so
 * in a later layer: `variants` over `base`, `compounds` over `variants`.
 */
const src = path.join(import.meta.dirname, '../src')

/** What each class by itself declares, with the layer: `{ base: ['display base', …] }`. */
function declared(file) {
  const classes = {}
  postcss.parse(readFileSync(file, 'utf8')).walkDecls((node) => {
    if (!node.parent.selector || node.prop.startsWith('--') || node.prop === 'composes') return
    let layer = null
    for (let at = node.parent; at.type !== 'root'; at = at.parent) if (at.type === 'atrule' && at.name === 'layer') layer = at.params
    for (const selector of node.parent.selectors) {
      const [, name] = selector.match(/^\.([\w-]+)$/) ?? []
      if (name) (classes[name] ??= []).push([node.prop, layer])
    }
  })
  return classes
}

const button = declared(path.join(src, 'actions/button/button.module.css'))
/** What a Button written like this declares: its base, its size, its variant (any, where it names none) and its icon alone. */
function buttonOf(tag) {
  const { base, sm, md, lg, xl, solid, outline, text, iconOnly } = button
  const variant = tag.match(/variant="(\w+)"/)?.[1]
  const size = tag.match(/size="(\w+)"/)?.[1] ?? 'md'
  return [base, { sm, md, lg, xl }[size], ...(variant ? [button[variant]] : [solid, outline, text]), /\biconOnly\b/.test(tag) ? iconOnly : []].flat().filter(Boolean)
}
/** The same property, or a shorthand and one of its own. `flex` sets nothing of `flex-wrap`. */
const clash = (one, other) => one === other || (![one, other].includes('flex') && (one.startsWith(`${other}-`) || other.startsWith(`${one}-`)))

test('what a component sets on its Button never depends on which stylesheet loads first', () => {
  const found = []
  for (const file of readdirSync(src, { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.tsx') || file.startsWith('email')) continue
    const text = readFileSync(path.join(src, file), 'utf8')
    const [, sheet] = text.match(/import styles from '(\.\/[^']+\.module\.css)'/) ?? []
    if (!sheet) continue
    const own = declared(path.join(src, path.dirname(file), sheet))
    for (const [, tag] of text.matchAll(/<(?:Button|PopoverTrigger|DialogTrigger|MenuTrigger|DialogClose)\b((?:=>|<[^<>]*>|[^<>])*?)>/gs)) {
      for (const [, value] of tag.matchAll(/className=\{([^}]*)\}/g)) {
        for (const [, name] of value.matchAll(/styles\.(\w+)/g)) {
          for (const [prop, layer] of own[name] ?? []) {
            // On paper both only ever hide it.
            if (layer !== 'print' && buttonOf(tag).some(([other, its]) => its === layer && clash(prop, other))) found.push(`${file}: .${name} { ${prop} } in ${layer}`)
          }
        }
      }
    }
  }
  assert.deepEqual([...new Set(found)], [])
})
