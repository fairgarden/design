'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import {
  IndexRow,
  IndexRowMeta,
  IndexRows,
  IndexRowsList,
  IndexRowTitle,
  IndexRowTitleLink,
} from '@fairgarden/design/content/index-rows'
import { Skeleton, SkeletonGroup } from '@fairgarden/design/feedback/skeleton'
import styles from './rows.module.css'

const workDays = [
  { name: 'Creek Trail bridge', place: 'North trailhead' },
  { name: 'Orchard pruning', place: 'Barn lot' },
  { name: 'Seed sorting', place: 'Greenhouse' },
]

/** How long the pretend request takes. */
const LOAD_MS = 3000

/** A list that takes a moment to load: the same Index Rows before and after, with Skeletons until the data is in. */
export function SkeletonRows() {
  const [loading, setLoading] = React.useState(true)
  const [request, setRequest] = React.useState(0)

  // Stands in for a fetch.
  React.useEffect(() => {
    const timer = setTimeout(() => setLoading(false), LOAD_MS)
    return () => clearTimeout(timer)
  }, [request])

  const reload = () => {
    setLoading(true)
    setRequest((count) => count + 1)
  }

  return (
    <div className={styles.stack}>
      {loading ? (
        <SkeletonGroup label="Loading the work days…">
          <IndexRows kind="related">
            <IndexRowsList>
              {workDays.map(({ name }, index) => (
                <IndexRow key={name} thumb={<Skeleton shape="round" width={72} height={72} />}>
                  <IndexRowTitle>
                    <Skeleton width={`${16 - index * 2}ch`} />
                  </IndexRowTitle>
                  <IndexRowMeta>
                    <Skeleton width="12ch" />
                  </IndexRowMeta>
                </IndexRow>
              ))}
            </IndexRowsList>
          </IndexRows>
        </SkeletonGroup>
      ) : (
        <IndexRows kind="related">
          <IndexRowsList>
            {workDays.map(({ name, place }) => (
              <IndexRow key={name} thumb={<span className={styles.initial}>{name[0]}</span>}>
                <IndexRowTitle>
                  <IndexRowTitleLink href="#work-days">{name}</IndexRowTitleLink>
                </IndexRowTitle>
                <IndexRowMeta>{place}</IndexRowMeta>
              </IndexRow>
            ))}
          </IndexRowsList>
        </IndexRows>
      )}
      <Button size="sm" onClick={reload}>
        Reload
      </Button>
    </div>
  )
}
