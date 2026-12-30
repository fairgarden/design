import * as React from 'react'

import { useIsoLayoutEffect } from './useIsoLayoutEffect'

/*
 * Internal: a box that shows a value as its reader writes it, and posts it
 * plain. The box has the name, always: it is what a form posts before the page
 * has its script, and what a browser goes by as it gives back what was typed
 * on a page that is opened again. With the script the plain value is put in
 * its place as the form's data is gathered (`formdata`), whoever gathers it: a
 * submit, an action, or `new FormData(form)`.
 *
 * Not exported from any index.
 */

/** Posts `plain` for the box. `beside` is for a box whose hidden input posts under the same name right after it: one is left of the two. */
export function usePosted(box: React.RefObject<HTMLInputElement | null>, plain: string, { beside = false }: { beside?: boolean } = {}) {
  const latest = React.useRef(plain)
  useIsoLayoutEffect(() => {
    latest.current = plain
  })

  useIsoLayoutEffect(() => {
    const root = box.current?.getRootNode()
    const put = (event: Event) => {
      const input = box.current
      if (!input?.name || input.form !== event.target) return
      const { formData } = event as FormDataEvent
      const { name } = input
      const all = formData.getAll(name)
      // By what it says: another box may have the same name. A disabled one isn't there.
      const at = input.matches(':disabled') ? -1 : all.indexOf(input.value)
      if (at < 0) return
      all.splice(at, beside ? 2 : 1, latest.current)
      if (all.length === 1) return formData.set(name, all[0])
      formData.delete(name)
      for (const value of all) formData.append(name, value)
    }
    // Before the form's own listeners hear of it.
    root?.addEventListener('formdata', put, true)
    return () => root?.removeEventListener('formdata', put, true)
  }, [box, beside])
}
