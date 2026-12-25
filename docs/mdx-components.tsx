import NextLink from 'next/link'
import type * as React from 'react'
import type { MDXComponents } from 'mdx/types'
import { createMdxComponents } from '@fairgarden/design/utils/docs/createMdxComponents'
import { PagesIndex } from './components/PagesIndex'
import { Rule, RuleNumber, Rules } from './components/Rules'

const designComponents = createMdxComponents({
  Link: NextLink,
  externalLabel: '(external site)',
  components: { PagesIndex, Rule, Rules },
})
const Anchor = designComponents.a as React.ComponentType<React.ComponentProps<'a'>>

/**
 * The design system's MDX map, with next/link for internal links and the
 * site's section index and rules. `pre` is required: transformHtmlCodeBlock replaces
 * every fenced code block with `<pre data-precompute=…>`, which only
 * CodeHighlighter can render. Exported so createTypes renders JSDoc
 * descriptions with the same map.
 */
export const mdxComponents: MDXComponents = {
  ...designComponents,
  a: ({ children, ...props }: React.ComponentProps<'a'>) => (
    <Anchor {...props}>
      <RuleNumber>{children}</RuleNumber>
    </Anchor>
  ),
}

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return { ...components, ...mdxComponents }
}
