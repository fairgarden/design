'use client'

import * as React from 'react'
import { Link } from '@fairgarden/design/actions/link'
import { Skeleton, SkeletonGroup, SkeletonText } from '@fairgarden/design/feedback/skeleton'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { Input } from '@fairgarden/design/forms/input'
import { NavigationBar } from '@fairgarden/design/navigation/navigation-bar'
import { SidebarNav } from '@fairgarden/design/navigation/sidebar-nav'
import {
  TableOfContents,
  TableOfContentsContext,
} from '@fairgarden/design/navigation/table-of-contents'
import { AppLayout, AppLayoutDrawer } from '@fairgarden/design/page/app-layout'
import type from '@fairgarden/design/utils/type.module.css'
import { history, rules } from './garden'
import styles from './pending.module.css'

const DETAILS = '/garden/details'
const HISTORY = '/garden/history'
const RULES = '/garden/rules'

const titles: Record<string, string> = {
  [DETAILS]: 'Your details',
  [HISTORY]: 'The garden’s history',
  [RULES]: 'Garden rules',
}

const pages = [
  { title: 'Garden', items: Object.entries(titles).map(([href, title]) => ({ href, title })) },
]

/** How long the pretend server takes to make a page. */
const PAGE_MS = 1500

function Details() {
  return (
    <Field name="phone">
      <FieldLabel>Phone Number</FieldLabel>
      <Input type="tel" autoComplete="tel" />
    </Field>
  )
}

function History({ renderLink }: { renderLink: (href: string) => React.ReactElement }) {
  return (
    <>
      {history.map((part) => (
        <p key={part} className={type.typeBody}>
          {part}
        </p>
      ))}
      <p className={type.typeBody}>
        What the members have agreed on since is in{' '}
        <Link href={RULES} render={renderLink(RULES)}>
          the rules
        </Link>
        .
      </p>
    </>
  )
}

function Rules() {
  return rules.map(({ id, title, text }) => (
    <section key={id} className={styles.rule}>
      <h2 id={id} className={type.typeSubhead}>
        {title}
      </h2>
      <p className={type.typeBody}>{text}</p>
    </section>
  ))
}

/** The contents of a page on its way, in the column or over the page, whichever there is room for. */
function ContentsSkeleton() {
  const { kind } = React.useContext(TableOfContentsContext)
  if (kind === 'bar') return <Skeleton shape="box" height="var(--fgd-size-control-md)" />
  return <SkeletonText lines={3} />
}

function Page({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={styles.page}>
      <h1 className={type.typeH2}>{title}</h1>
      {children}
    </div>
  )
}

/**
 * An app whose pages take a moment to come. What stands in for the next one
 * is in the layout's `pending` slot: its title, which is known, over
 * Skeletons, exactly where the page will be. The page being left stays under
 * it, unseen, so turning back finds what was typed there. The app's router
 * says when the next page is there; here, a timer does.
 */
export function AppLayoutPending() {
  const [page, setPage] = React.useState(DETAILS)
  const [next, setNext] = React.useState<string>()
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  React.useEffect(() => () => clearTimeout(timer.current), [])

  const goTo = (href: string) => {
    clearTimeout(timer.current)
    // Back to the page they are on: it is still there.
    if (href === page) return setNext(undefined)
    setNext(href)
    timer.current = setTimeout(() => {
      setPage(href)
      setNext(undefined)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }, PAGE_MS)
  }

  const shown = next ?? page
  const renderLink = (href: string) => (
    <a
      href={href}
      onClick={(event) => {
        event.preventDefault()
        goTo(href)
      }}
    />
  )

  return (
    <AppLayout
      preset="meadow"
      mainId="pending-main"
      skipLabel="Skip to main content"
      header={
        <NavigationBar
          wide
          skipLabel={null}
          logo={<span className={`${type.typeKicker} ${styles.wordmark}`}>Community Garden</span>}
          logoLabel="Community Garden home"
          logoHref={DETAILS}
          renderLink={renderLink}
          drawer={<AppLayoutDrawer label="Menu" closeLabel="Close" />}
        />
      }
      sidebar={<SidebarNav items={pages} currentPath={shown} label="Garden" renderLink={renderLink} />}
      toc={
        shown !== RULES ? undefined : next ? (
          <ContentsSkeleton />
        ) : (
          <TableOfContents items={rules} label="Contents" />
        )
      }
      pending={
        next ? (
          <Page title={titles[next]}>
            <SkeletonGroup label={`Loading ${titles[next]}…`}>
              <SkeletonText lines={4} />
            </SkeletonGroup>
          </Page>
        ) : undefined
      }
    >
      <Page title={titles[page]}>
        {page === DETAILS ? <Details /> : page === HISTORY ? <History renderLink={renderLink} /> : <Rules />}
      </Page>
    </AppLayout>
  )
}
