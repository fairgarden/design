import * as React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import type { SitemapSectionData } from '@fairgarden/docs/createSitemap/types'
import { sitemapHref } from '@fairgarden/design/utils/docs/toSidebarItems'
import { punctuate } from '../../vale/remark-punctuation.mjs'
import ActionsIntroduction from '../app/(lib)/actions/introduction.mdx'
import ContentIntroduction from '../app/(lib)/content/introduction.mdx'
import DataIntroduction from '../app/(lib)/data/introduction.mdx'
import DisclosureIntroduction from '../app/(lib)/disclosure/introduction.mdx'
import EmailIntroduction from '../app/(lib)/email/introduction.mdx'
import FeedbackIntroduction from '../app/(lib)/feedback/introduction.mdx'
import FoundationsIntroduction from '../app/(lib)/foundations/introduction.mdx'
import FormsIntroduction from '../app/(lib)/forms/introduction.mdx'
import NavigationIntroduction from '../app/(lib)/navigation/introduction.mdx'
import OverlaysIntroduction from '../app/(lib)/overlays/introduction.mdx'
import PageIntroduction from '../app/(lib)/page/introduction.mdx'
import SystemIntroduction from '../app/(lib)/system/introduction.mdx'
import styles from './pages-index.module.css'

/**
 * What a section says above its cards, by the section's address. The index file
 * itself is generated whole, so such words live in an `introduction.mdx` beside it.
 */
const introductions: Record<string, React.ComponentType> = {
  '/actions': ActionsIntroduction,
  '/content': ContentIntroduction,
  '/data': DataIntroduction,
  '/disclosure': DisclosureIntroduction,
  '/email': EmailIntroduction,
  '/feedback': FeedbackIntroduction,
  '/foundations': FoundationsIntroduction,
  '/forms': FormsIntroduction,
  '/navigation': NavigationIntroduction,
  '/overlays': OverlaysIntroduction,
  '/page': PageIntroduction,
  '/system': SystemIntroduction,
}

/**
 * Wraps the auto-generated part of each section index (`extractToIndex`
 * `indexWrapperComponent`). `data` is injected at build time; `children` is
 * the generated markdown, which stays readable on GitHub but is replaced here
 * by cards.
 *
 * A page's image is the first of its `openGraph.images` (one demo's OpenGraph
 * image, see app/(lib)/og.ts). On the card it is decorative: the title names
 * the link, and the alt text would only repeat it ahead of the title.
 */
export function PagesIndex({ data }: { data?: SitemapSectionData; children?: React.ReactNode }) {
  if (!data) return null
  const Introduction = introductions[sitemapHref(data.prefix, '')]
  return (
    <>
      {Introduction ? <Introduction /> : null}
      <ul className={styles.index}>
        {data.pages.map((page) => (
          <li key={page.path}>
            <Link href={sitemapHref(data.prefix, page.path)} className={styles.indexCard}>
              {page.image ? (
                <Image
                  src={page.image.url}
                  alt=""
                  width={1200}
                  height={630}
                  sizes="(min-width: 640px) 50vw, 100vw"
                  className={styles.indexImage}
                />
              ) : null}
              <span className={styles.indexTitle}>{punctuate(page.title ?? '')}</span>
              <span className={styles.indexDescription}>{punctuate(page.description?.replaceAll('`', '') ?? '')}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
