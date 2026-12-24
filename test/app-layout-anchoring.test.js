import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import postcss from 'postcss'

/*
 * No page layout says `overflow-anchor`. A line of contents can come over a
 * page while the next one is on its way, and go again as the reader turns
 * back. Left alone, a browser makes up for both, and they are where they were.
 * A rule on a part of the page leaves Chromium 57 px off, and one on the whole
 * of it for the while between leaves Firefox as far, as it comes off with the
 * line. The browser suite runs in Chromium only, so it can't see the second.
 */
for (const file of ['page/page-frame/page-frame.module.css', 'page/app-layout/app-layout.module.css', 'page/docs-layout/docs-layout.module.css']) {
  test(`${file} leaves keeping the reader's place to the browser`, () => {
    const found = []
    postcss.parse(readFileSync(path.join(import.meta.dirname, '../src', file), 'utf8'), { from: file }).walkDecls('overflow-anchor', (node) => {
      found.push(`line ${node.source.start.line}: ${node.parent.selector}`)
    })
    assert.deepEqual(found, [])
  })
}
