/*
 * A component holds no words of its own: an app passes every one, in its own
 * language (src/utils/words.tsx). This finds the ones that slip in:
 *
 * - text written in JSX;
 * - a string that becomes a child, or an attribute people read or hear;
 * - a prop's default words;
 * - any other string that reads like words, wherever it is kept, and a
 *   template that puts words between its values.
 *
 * Errors for developers, class names, types, key names and identifiers pass.
 */

/** Attributes and props whose strings people read or hear: a saved file's name too. */
const SPOKEN =
  /^(aria-(label|description|placeholder|roledescription|valuetext)|alt|download|fileName|label|placeholder|title|words|.*(Label|Labels|Placeholder|Text|Title|Words))$/

/** Key names (KeyboardEvent.key), which are compared, never shown. */
const KEYS = /^(Arrow(Down|Left|Right|Up)|Backspace|End|Enter|Escape|Home|(Control|Meta)\+K)$/

const LETTERS = /\p{L}/u

/** A capitalized word, a phrase, a parenthesis or an ellipsis: not an identifier, a path or a class list. */
function readsLikeWords(text) {
  const value = text.trim()
  if (KEYS.test(value)) return false
  return (
    /^\p{Lu}\p{Ll}+([ ,.:…'’!?]|$)/u.test(value) ||
    /\p{Ll}…/u.test(value) ||
    /^\(\p{L}[\p{L} ]+\)$/u.test(value)
  )
}

/** Words a template puts between two values, `${n} of ${total}`, but for a border's style. */
const joinsWithWords = (node) =>
  node.type === 'TemplateLiteral' &&
  node.quasis
    .slice(1, -1)
    .some(({ value }) => /^ (?!(solid|dashed|dotted|double) $)\p{Ll}[\p{L} ]* $/u.test(value.cooked))

const COMPARES = /^([=!]==?|[<>]=?|in|instanceof)$/

/** The literal text of a string or a template, without its values. */
function textOf(node) {
  if (node.type === 'Literal') return typeof node.value === 'string' ? node.value : null
  if (node.type === 'TemplateLiteral') return node.quasis.map((quasi) => quasi.value.cooked).join('')
  return null
}

const nameOf = (key) =>
  key?.type === 'Identifier' || key?.type === 'JSXIdentifier'
    ? key.name
    : key?.type === 'Literal'
      ? String(key.value)
      : null

/** Where a value can end up, from the string out: through `+`, `??`, `||`, `&&`, `?:`, arrays and functions' results. */
function destination(node) {
  let child = node
  let parent = node.parent
  for (;;) {
    switch (parent?.type) {
      case 'LogicalExpression':
        break
      case 'BinaryExpression':
        if (parent.operator !== '+') return null
        break
      case 'ConditionalExpression':
        if (parent.test === child) return null
        break
      case 'ArrayExpression':
      case 'TSAsExpression':
      case 'TSSatisfiesExpression':
      case 'JSXExpressionContainer':
        break
      case 'ArrowFunctionExpression':
        if (parent.body !== child) return null
        break
      default:
        return { parent, child }
    }
    child = parent
    parent = parent.parent
  }
}

/** Strings no reader sees: imports, types, errors, comparisons, displayName. */
function isForDevelopers(node) {
  if (node.parent?.type === 'ExpressionStatement') return true
  for (let child = node, parent = node.parent; parent; child = parent, parent = parent.parent) {
    if (/^(Import|Export(All|Named))Declaration$/.test(parent.type) && parent.source === child) return true
    if (/^TS(Type|Literal|Union|Indexed|Interface)/.test(parent.type)) return true
    if (parent.type === 'ImportExpression') return true
    if (parent.type === 'NewExpression' && /Error$/.test(parent.callee.name ?? '')) return true
    if (parent.type === 'CallExpression' && parent.callee.object?.name === 'console') return true
    if (parent.type === 'BinaryExpression' && COMPARES.test(parent.operator)) return true
    if (parent.type === 'SwitchCase' && parent.test === child) return true
    if (parent.type === 'AssignmentExpression' && parent.left.property?.name === 'displayName') return true
    if (parent.type === 'BlockStatement') return false
  }
  return false
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      text: 'A component holds no words of its own: take "{{text}}" as a prop (src/utils/words.tsx), so an app can pass it in its own language.',
    },
  },
  create(context) {
    const report = (node, text) =>
      context.report({ node, messageId: 'text', data: { text: text.trim().replace(/\s+/g, ' ').slice(0, 60) } })

    const check = (node) => {
      const text = textOf(node)
      if (text === null || !LETTERS.test(text) || isForDevelopers(node)) return
      if (readsLikeWords(text) || joinsWithWords(node)) return report(node, text)

      const end = destination(node)
      if (end === null) return
      const { parent, child } = end
      const shown =
        // A child: `{open ? 'less' : 'more'}`.
        ((parent.type === 'JSXElement' || parent.type === 'JSXFragment') && parent.children.includes(child)) ||
        (parent.type === 'JSXAttribute' && SPOKEN.test(nameOf(parent.name) ?? '')) ||
        // A default: `{ label = 'close' }`, or a value kept for one.
        (parent.type === 'AssignmentPattern' && SPOKEN.test(nameOf(parent.left) ?? '')) ||
        (parent.type === 'Property' && parent.value === child && SPOKEN.test(nameOf(parent.key) ?? ''))
      if (shown) report(node, text)
    }

    return {
      JSXText(node) {
        if (LETTERS.test(node.value)) report(node, node.value)
      },
      Literal: check,
      TemplateLiteral: check,
    }
  },
}
