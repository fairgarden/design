import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h, createRef } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { useMergedRef } from '../src/utils/assignRef.ts'

/** The one ref the hook makes of two. */
function merged(a, b) {
  let ref
  const Probe = () => {
    ref = useMergedRef(a, b)
    return null
  }
  render(h(Probe))
  return ref
}

test("a merged ref calls the cleanup a callback ref returned, and never hands it `null`", () => {
  const seen = []
  const own = createRef()
  const ref = merged((node) => {
    seen.push(node)
    return () => seen.push('cleanup')
  }, own)

  const cleanup = ref('first')
  assert.equal(own.current, 'first')
  cleanup()
  assert.equal(own.current, null)
  ref('second')
  assert.deepEqual(seen, ['first', 'cleanup', 'second'])
})

test('a merged ref hands `null` to a callback ref that returned nothing', () => {
  const seen = []
  const ref = merged((node) => void seen.push(node), createRef())
  ref('first')()
  assert.deepEqual(seen, ['first', null])
})

test('a merged ref cleans up when a component passes `null` on by hand', () => {
  const seen = []
  const own = createRef()
  const ref = merged(() => () => seen.push('cleanup'), own)
  ref('first')
  ref(null)
  assert.equal(own.current, null)
  assert.deepEqual(seen, ['cleanup'])
})
