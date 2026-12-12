'use client'

import * as React from 'react'
import type { UseCopierOpts } from '@fairgarden/docs/useCopier'

import { useToastManager, type ToastOptions } from '../../feedback/toast'
import { say } from '../../utils/words'
import { useCodeBlockWords, type CodeBlockCopy, type CodeBlockWords } from './CodeBlockWords'

/*
 * Internal to Code Block and Demo: copy feedback as toasts (§10.17), never
 * as text in the header or a changed glyph in the actions. Copy source and
 * "Copy all files as Markdown" report through useCode's `copy` option: the
 * engine's copier calls `onCopied` or `onError` once the clipboard write
 * settles. Copy link reports through its own useCopier. A success toast
 * ("VolunteerShift.tsx copied", "Link copied", "Markdown copied")
 * auto-dismisses; a failure is a danger toast, which persists until
 * dismissed. Every copy toast shares one id, so a new copy replaces the one
 * showing instead of queueing behind it.
 *
 * The toasts go to the design system's ToastProvider above the block. With
 * none, copying stays silent: no toast and no error. Not exported from the
 * index.
 */

type CopyRequest = CodeBlockCopy

type CopyFunction = (event: React.MouseEvent<Element>) => Promise<void>

type AddToast = (options: ToastOptions) => void

/** One id for every copy toast on the page: a new copy replaces the one showing. */
const COPY_TOAST_ID = 'fgd-code-block-copy'

function copyToast(words: CodeBlockWords, copy: CopyRequest, ok: boolean): ToastOptions {
  return ok
    ? { id: COPY_TOAST_ID, status: 'success', title: say(words.copied, copy) }
    : {
        id: COPY_TOAST_ID,
        status: 'danger',
        title: say(words.copyFailed, copy),
        description: words.copyFailedReason,
      }
}

export type CopyToasts = {
  /** useCode's `copy` option: the source and Markdown copies' outcomes. */
  copyOpts: UseCopierOpts
  /** The link's useCopier options. */
  linkOpts: UseCopierOpts
  /** Wraps useCode's `copy` or `copyMarkdown`, so its toast says what was copied. */
  track: (kind: 'source' | 'markdown', copy: CopyFunction, file?: string) => CopyFunction
  /** The provider's `add`, set by CopyToaster; `null` without a provider. */
  toastRef: React.RefObject<AddToast | null>
}

/** The copy toasts for one block: pass `copyOpts` to useCode and the rest to CodeBlockSection. */
export function useCopyToasts(): CopyToasts {
  const toastRef = React.useRef<AddToast | null>(null)
  // The latest words, so new ones never rebuild the callbacks useCode holds.
  const words = useCodeBlockWords()
  const wordsRef = React.useRef(words)
  React.useEffect(() => {
    wordsRef.current = words
  }, [words])
  // useCode hands its one `copy` option to both copiers, so the source and
  // Markdown copies report through the same callbacks, in the order they were
  // made; each click queues what it copies. A copy with nothing to write
  // reports neither outcome (and shows no toast), so its entry is dropped
  // once the copy settles.
  const queue = React.useRef<CopyRequest[]>([])

  return React.useMemo<CopyToasts>(() => {
    const show = (request: CopyRequest | undefined, ok: boolean) => {
      if (request) toastRef.current?.(copyToast(wordsRef.current, request, ok))
    }
    return {
      toastRef,
      copyOpts: {
        onCopied: () => show(queue.current.shift(), true),
        onError: () => show(queue.current.shift(), false),
      },
      linkOpts: {
        onCopied: () => show({ kind: 'link' }, true),
        onError: () => show({ kind: 'link' }, false),
      },
      track: (kind, copy, file) => async (event) => {
        const request: CopyRequest = { kind, file }
        queue.current.push(request)
        try {
          await copy(event)
        } finally {
          const index = queue.current.indexOf(request)
          if (index !== -1) queue.current.splice(index, 1)
        }
      },
    }
  }, [])
}

/**
 * The provider's toast manager, or `null` outside a ToastProvider. Base
 * UI's manager hook throws outside its provider before it calls any other
 * hook, so catching that keeps the hook order stable: a block never moves
 * in or out of a provider without remounting.
 */
function useOptionalToastManager() {
  try {
    return useToastManager()
  } catch {
    return null
  }
}

/**
 * Hands the page's toast manager to a block's copy toasts. A leaf of its
 * own, so a toast coming or going re-renders only this, never the block.
 */
export function CopyToaster(props: { toasts: CopyToasts }) {
  const { toasts } = props
  const manager = useOptionalToastManager()
  const add = manager ? manager.add : null

  React.useEffect(() => {
    toasts.toastRef.current = add
    return () => {
      toasts.toastRef.current = null
    }
  }, [add, toasts])

  return null
}
