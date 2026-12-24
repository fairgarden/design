import type * as React from 'react'

/**
 * Whether a click takes this tab to another page, or another part of it: on a
 * link, and not asking for a new tab, a new window or a download. What opened
 * over the page to hold that link (the Nav Drawer, the Account and
 * Notification Menus) closes then: a client-side router leaves the header,
 * and whatever it has open, as it is.
 */
export function followsLink(event: React.MouseEvent): boolean {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null
  if (link === null || link.hasAttribute('download')) return false
  const target = link.getAttribute('target')
  return target === null || target === '' || target === '_self'
}
