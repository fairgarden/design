import { NavigationBar } from '@fairgarden/design/navigation/navigation-bar'
import { SidebarNav } from '@fairgarden/design/navigation/sidebar-nav'
import { AppLayout, AppLayoutDrawer } from '@fairgarden/design/page/app-layout'
import styles from './basic.module.css'

const pages = [{ title: 'Seed library', href: '#seeds' }]

export function AppLayoutBasic() {
  return (
    <AppLayout
      skipLabel="Skip to main content"
      header={
        <NavigationBar
          wide
          skipLabel={null}
          logo="Community Garden"
          logoLabel="Community Garden home"
          drawer={<AppLayoutDrawer label="Menu" closeLabel="Close" />}
        />
      }
      sidebar={<SidebarNav label="Garden" items={pages} />}
    >
      <h1 className={styles.title}>Seed library</h1>
      <p>Beans, squash and calendula, by the north gate.</p>
    </AppLayout>
  )
}
