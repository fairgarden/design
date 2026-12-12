import * as React from 'react'

import { Link as DesignLink } from '../../actions/link'
import { cx } from '../className'
import { Pre, type PreProps } from './Pre'
import styles from './mdx.module.css'

/*
 * createMdxComponents: the MDX component map for a docs site built on
 * `@fairgarden/docs`, in the design system's type roles and components.
 * `pre` is the Code Block, through CodeHighlighter (code-split, with its
 * loading state, its emphasis window in the server HTML); headings link to
 * themselves; links are the design system's Link. No framework code: pass
 * your router's link as `Link`.
 */

type ElementProps<T extends keyof React.JSX.IntrinsicElements> = React.ComponentProps<T>

/** A link component for internal hrefs, such as next/link. */
export type MdxLinkComponent = React.ComponentType<{
  href: string
  children?: React.ReactNode
  className?: string
}>

/** Options for createMdxComponents. Every one is optional. */
export type CreateMdxComponentsOptions = {
  /**
   * Renders links to internal paths (`/…`), such as next/link, as the
   * design system's Link's element. Default: a plain `a`.
   */
  Link?: MdxLinkComponent
  /** Renders `img`, such as next/image. Default: the plain element. */
  Image?: React.ElementType<ElementProps<'img'>>
  /**
   * What the mark on links to other sites says to assistive technology:
   * Link's `externalLabel`, "(external site)". The map is made once for
   * every page, so pass an element that finds the page's language as it
   * renders. Omitted, only the eye sees the mark.
   */
  externalLabel?: React.ReactNode
  /** Fenced blocks' CodeHighlighter `Content`. Default: `CodeBlockLazy`. */
  Content?: PreProps['Content']
  /** Fenced blocks' CodeHighlighter `ContentLoading`. Default: `CodeBlockLoading`. */
  ContentLoading?: PreProps['ContentLoading']
  /**
   * When fenced blocks highlight. Default: the engine's own (`'idle'`). Pass
   * `'init'` only to show server-side highlighting, which costs server work
   * and page weight.
   */
  highlightAfter?: PreProps['highlightAfter']
  /**
   * The source enhancers the server runs on fenced blocks' code. Default
   * `serverSourceEnhancers`: the engine's emphasis enhancer with the options
   * demos get, so every block's emphasis window is in the first paint and
   * nothing changes size after hydration [D201]. Pass the enhancers your
   * `demoEmphasisOptions` make, if you set them, or `[]` to run none.
   */
  sourceEnhancers?: PreProps['sourceEnhancers']
  /** More components, or replacements for any of the map's, merged last. */
  components?: Record<string, React.ElementType>
}

/** The map createMdxComponents returns. */
export type MdxComponents = Record<string, React.ElementType>

/** A heading that links to itself when it has an id (rehype-slug gives each one). */
function heading<T extends 'h2' | 'h3' | 'h4'>(Tag: T, className: string) {
  function Heading({ className: extra, id, children, ...props }: ElementProps<T>) {
    const Element = Tag as React.ElementType
    return (
      <Element {...props} id={id} className={cx(className, extra)}>
        {id ? (
          <a href={`#${id}`} className={styles.anchor}>
            {children}
          </a>
        ) : (
          children
        )}
      </Element>
    )
  }
  Heading.displayName = `Mdx${Tag.toUpperCase()}`
  return Heading
}

/**
 * The MDX component map: `pre` (the Code Block, through CodeHighlighter),
 * `code` (inline code in the syntax tiers), `h1`–`h4` (h2–h4 link to
 * themselves), `p`, `a` (the design system's Link), `ul`, `ol`, `table`,
 * `blockquote`, `hr`, and `img` when an `Image` is given. Use it as the
 * return of your `useMDXComponents`, and as the types factories'
 * `components`.
 */
export function createMdxComponents(options: CreateMdxComponentsOptions = {}): MdxComponents {
  const {
    Link,
    Image,
    externalLabel,
    Content,
    ContentLoading,
    highlightAfter,
    sourceEnhancers,
    components,
  } = options

  function MdxPre(props: PreProps) {
    return (
      <Pre
        Content={Content}
        ContentLoading={ContentLoading}
        highlightAfter={highlightAfter}
        sourceEnhancers={sourceEnhancers}
        {...props}
      />
    )
  }

  /**
   * Links in running text are the design system's inline Link. Internal
   * links render through `Link` when given; absolute URLs get the external
   * mark.
   */
  function MdxA({ href = '', children, id }: ElementProps<'a'>) {
    if (href.startsWith('/') && Link) {
      return (
        <DesignLink id={id} render={<Link href={href} />}>
          {children}
        </DesignLink>
      )
    }
    return (
      <DesignLink
        id={id}
        href={href}
        external={/^https?:\/\//.test(href) || undefined}
        externalLabel={externalLabel}
      >
        {children}
      </DesignLink>
    )
  }

  const map: MdxComponents = {
    pre: MdxPre,
    code: ({ className, ...props }: ElementProps<'code'>) => (
      <code {...props} className={cx(styles.code, className)} />
    ),
    h1: ({ className, ...props }: ElementProps<'h1'>) => (
      <h1 {...props} className={cx(styles.h1, className)} />
    ),
    h2: heading('h2', styles.h2),
    h3: heading('h3', styles.h3),
    h4: heading('h4', styles.h4),
    p: ({ className, ...props }: ElementProps<'p'>) => (
      <p {...props} className={cx(styles.p, className)} />
    ),
    a: MdxA,
    ul: ({ className, ...props }: ElementProps<'ul'>) => (
      <ul {...props} className={cx(styles.list, className)} />
    ),
    ol: ({ className, ...props }: ElementProps<'ol'>) => (
      <ol {...props} className={cx(styles.list, className)} />
    ),
    table: ({ className, ...props }: ElementProps<'table'>) => (
      <div className={styles.tableWrap}>
        <table {...props} className={cx(styles.table, className)} />
      </div>
    ),
    blockquote: ({ className, ...props }: ElementProps<'blockquote'>) => (
      <blockquote {...props} className={cx(styles.blockquote, className)} />
    ),
    hr: ({ className, ...props }: ElementProps<'hr'>) => (
      <hr {...props} className={cx(styles.hr, className)} />
    ),
  }
  if (Image) map.img = Image

  return { ...map, ...components }
}
