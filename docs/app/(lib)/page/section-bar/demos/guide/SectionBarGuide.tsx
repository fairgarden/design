'use client'

import * as React from 'react'
import { SectionBar } from '@fairgarden/design/page/section-bar'
import { Search } from '@fairgarden/design/forms/search'
import styles from './guide.module.css'

const birds = [
  { value: 'Wood Thrush', secondaryName: 'Hylocichla mustelina' },
  { value: 'Hermit Thrush', secondaryName: 'Catharus guttatus' },
  { value: 'Veery', secondaryName: 'Catharus fuscescens' },
]

/** The guide bar: search at the start, the centred breadcrumb, Jump to and the Listen jump at the end. */
export function SectionBarGuide() {
  const [docked, setDocked] = React.useState(false)

  return (
    <div className={styles.page}>
      <SectionBar
        kind="guide"
        docked={docked}
        onDockChange={setDocked}
        search={
          <Search
            label="Search the guide"
            placeholder="Search…"
            clearLabel="Clear search"
            hideSubmit
            items={birds}
            emptyText={(query) => `No results for '${query}'`}
          />
        }
        items={[
          { label: 'Field guide', href: '#guide-overview' },
          { label: 'Thrushes', href: '#guide-overview' },
        ]}
        current="Wood Thrush"
        listen={{ href: '#guide-recordings', label: 'Listen', count: 6 }}
        sections={[
          { id: 'guide-overview', label: 'Overview' },
          { id: 'guide-recordings', label: 'Songs and calls' },
        ]}
        label="In this section"
        breadcrumbLabel="Breadcrumb"
        toggleLabel="Page path"
        overflowLabel="More levels"
        jumpLabel="Jump to"
      />
      <section id="guide-overview" className={styles.section}>
        <h2 className={styles.heading}>Overview</h2>
        <p className={styles.text}>A plump thrush of eastern forests, rust above and spotted below.</p>
      </section>
      <section id="guide-recordings" className={styles.section}>
        <h2 className={styles.heading}>Songs and calls</h2>
        <p className={styles.text}>Following Listen moves focus to this heading.</p>
      </section>
    </div>
  )
}
