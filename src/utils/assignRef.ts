import * as React from 'react'

/**
 * Writes a node to a consumer's ref (callback or object), for a component
 * that also keeps its own ref to the same node. Not exported from any index.
 */
export function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value)
  else if (ref) (ref as React.RefObject<T | null>).current = value
}

/** Gives a node to a ref, and answers how to take it back: by the cleanup a callback ref returned, else with `null`. */
function attach<T>(ref: React.Ref<T>, node: T): () => void {
  if (typeof ref !== 'function') {
    assignRef(ref, node)
    return () => assignRef(ref, null)
  }
  const cleanup = ref(node)
  return typeof cleanup === 'function' ? cleanup : () => void ref(null)
}

/**
 * One ref for two: either alone when the other is missing, else a callback
 * that writes both, whose identity changes only with theirs. A callback ref
 * that returns a cleanup has that called, and is never called with `null`, as
 * React would do. Not exported from any index.
 */
export function useMergedRef<T>(
  a: React.Ref<T> | undefined,
  b: React.Ref<T> | undefined
): React.Ref<T> | undefined {
  return React.useMemo(() => {
    if (!a) return b
    if (!b) return a
    let detach: (() => void) | null = null
    const release = () => {
      detach?.()
      detach = null
    }
    // Called with `null` only by a component that passes its ref on by hand.
    return (node: T | null) => {
      release()
      if (node === null) return undefined
      const undo = [attach(a, node), attach(b, node)]
      detach = () => undo.forEach((take) => take())
      return release
    }
  }, [a, b])
}
