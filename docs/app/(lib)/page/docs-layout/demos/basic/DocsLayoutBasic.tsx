import { NavigationBar } from '@fairgarden/design/navigation/navigation-bar'
import { SidebarNav } from '@fairgarden/design/navigation/sidebar-nav'
import {
  DocsLayout,
  DocsLayoutDrawer,
} from '@fairgarden/design/page/docs-layout'
import styles from './basic.module.css'

const pages = [{ title: 'Composting', href: '#composting' }]

export function DocsLayoutBasic() {
  return (
    <DocsLayout
      skipLabel="Skip to main content"
      header={
        <NavigationBar
          wide
          skipLabel={null}
          logo="Garden Handbook"
          logoLabel="Garden Handbook home"
          drawer={<DocsLayoutDrawer label="Menu" closeLabel="Close" />}
        />
      }
      sidebar={<SidebarNav label="Handbook" items={pages} />}
    >
      <h1 className={styles.title}>Composting</h1>
      <p>Every plot shares the compost by the north gate.</p>
    </DocsLayout>
  )
}
