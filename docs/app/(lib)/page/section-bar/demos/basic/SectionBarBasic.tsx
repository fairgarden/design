import { SectionBar } from '@fairgarden/design/page/section-bar'
import { SectionHeader } from '@fairgarden/design/page/section-header'
import styles from './basic.module.css'

const sections = [
  { id: 'soil', label: 'Test the soil' },
  { id: 'beds', label: 'Build the beds' },
]

export function SectionBarBasic() {
  return (
    <>
      <SectionBar
        items={[{ label: 'Guides', href: '#guides' }]}
        current="Start a garden"
        sections={sections}
        label="In this section"
        breadcrumbLabel="Breadcrumb"
        toggleLabel="Page path"
        overflowLabel="More levels"
        jumpLabel="Jump to"
      />
      <main className={styles.page}>
        <SectionHeader
          headingId="soil"
          heading="Test the soil"
          lede="Old lots can hold lead. Send a sample before you plant."
        />
        <SectionHeader
          headingId="beds"
          heading="Build the beds"
          lede="Raise them 12 inches, and wide enough to reach across."
        />
      </main>
    </>
  )
}
