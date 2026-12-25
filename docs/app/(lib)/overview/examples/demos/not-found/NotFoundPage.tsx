import { Link } from '@fairgarden/design/actions/link'
import { NavDrawer, NavDrawerLink } from '@fairgarden/design/navigation/nav-drawer'
import { NavigationBar } from '@fairgarden/design/navigation/navigation-bar'
import { NavigationMenu, NavigationMenuItem, NavigationMenuLink } from '@fairgarden/design/navigation/navigation-menu'
import { Footer } from '@fairgarden/design/page/footer'
import type from '@fairgarden/design/utils/type.module.css'
import styles from './not-found.module.css'

const pages = [
  { title: 'Programs', href: '/programs' },
  { title: 'News', href: '/news' },
  { title: 'Give', href: '/give' },
]

/**
 * A page that isn't there, in the site's own frame, so somebody still knows
 * where they are. It says what may have happened and where to go. The code is
 * small and last: it is for whoever is asked about it.
 */
export function NotFoundPage() {
  return (
    <div className={styles.page}>
      <NavigationBar
        logo={<span className={type.typeKicker}>Community Garden</span>}
        logoLabel="Community Garden home"
        logoHref="/"
        skipLabel="Skip to main content"
        skipHref="#not-found"
        drawer={
          <NavDrawer label="Menu" closeLabel="Close" navLabel="Main">
            {pages.map(({ title, href }) => (
              <NavDrawerLink key={href} href={href}>
                {title}
              </NavDrawerLink>
            ))}
          </NavDrawer>
        }
      >
        <NavigationMenu label="Main">
          {pages.map(({ title, href }) => (
            <NavigationMenuItem key={href}>
              <NavigationMenuLink href={href}>{title}</NavigationMenuLink>
            </NavigationMenuItem>
          ))}
        </NavigationMenu>
      </NavigationBar>

      <main id="not-found" tabIndex={-1} className={styles.main}>
        <h1 className={type.typeH2}>Page not found</h1>
        <p className={type.typeLead}>It may have moved, or its address may have a letter missing.</p>
        <ul className={styles.places}>
          <li>
            <Link href="/">Home</Link>
          </li>
          <li>
            <Link href="/programs">See all programs</Link>
          </li>
          <li>
            <Link href="/contact">Write to us</Link>
          </li>
        </ul>
        <p className={type.typeCaption}>Error 404</p>
      </main>

      <Footer
        brand="Community Garden"
        sitemapLabel="Site"
        sitemap={pages.map(({ title, href }) => ({ label: title, href, links: [] }))}
        legalLabel="Legal"
        legal={[{ label: 'Privacy', href: '/privacy' }]}
        copyright="© 2027 Community Garden"
      />
    </div>
  )
}
