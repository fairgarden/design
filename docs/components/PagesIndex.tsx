import * as React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import type { SitemapSectionData } from '@fairgarden/docs/createSitemap/types'
import { sitemapHref } from '@fairgarden/design/utils/docs/toSidebarItems'
import styles from './pages-index.module.css'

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
  return (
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
            <span className={styles.indexTitle}>{page.title}</span>
            <span className={styles.indexDescription}>{page.description}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
