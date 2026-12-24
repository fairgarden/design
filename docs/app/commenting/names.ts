/** The cases, each on a page of its own: what is selected or open on one is all there is. */
export const names = ['posting', 'panels', 'text', 'texts', 'editor'] as const

export type CaseName = (typeof names)[number]
