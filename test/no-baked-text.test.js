import { describe, it } from 'node:test'
import tsParser from '@typescript-eslint/parser'
import { RuleTester } from 'eslint'

import rule from '../eslint-rules/no-baked-text.js'

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true }, sourceType: 'module' } },
})
const errors = [{ messageId: 'text' }]
const bad = (code, count = 1) => ({ code, errors: Array(count).fill(errors[0]) })

tester.run('no-baked-text', rule, {
  valid: [
    // Words the app passes.
    '<button>{label}</button>',
    '<nav aria-label={label} />',
    'const text = say(emptyText, query)',
    // Figures and punctuation.
    '<span>{current}/{total}</span>',
    'const text = `${current}/${total}`',
    // Names nobody reads.
    "import styles from './Button'",
    "type Kind = 'Solid' | 'Outline'",
    "const name = `${styles.base} ${styles.open}`",
    "const edge = `${width} solid ${ink}`",
    "Button.displayName = 'Button'",
    "throw new Error('Pass a ' + name)",
    // Compared, never shown.
    "if (event.key === 'Enter') open()",
    "const mac = platform === 'Macintosh'",
    "switch (word) { case 'Error': return 1 }",
  ],
  invalid: [
    bad('<button>Close</button>'),
    bad('<nav aria-label="breadcrumb" />'),
    bad("<b>{open ? 'less' : 'more'}</b>", 2),
    bad("function Close({ label = 'close' }) { return label }"),
    // A saved file's name is read too.
    bad("function Save({ fileName = 'event.ics' }) { return fileName }"),
    bad("const Save = () => <a download=\"event.ics\" />"),
    bad("const words = { closeLabel: 'close' }"),
    bad("const status = 'Saved.'"),
    bad('const text = `Show all ${n} lines`'),
    bad('const text = (n, total) => `${n} of ${total}`'),
    bad("<b>{'Show all ' + n + ' lines'}</b>", 2),
    bad("<button aria-label={'Remove ' + name} />"),
    bad("const word = (status) => { switch (status) { case 'danger': return 'Error' } }"),
  ],
})
