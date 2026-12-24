/** Whether the reader asked for reduced motion, for what JavaScript moves (a strip's paging). */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
