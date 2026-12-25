'use client'

import { useState } from 'react'
import { Chip } from '@fairgarden/design/actions/chip'
import styles from './basic.module.css'

export function ChipBasic() {
  const [habitats, setHabitats] = useState(['Wetland', 'Prairie'])
  const remove = (name: string) =>
    setHabitats(habitats.filter((habitat) => habitat !== name))

  return (
    <div role="group" aria-label="Habitats" className={styles.chips}>
      {habitats.map((habitat) => (
        <Chip
          key={habitat}
          onRemove={() => remove(habitat)}
          removeLabel={`Remove ${habitat}`}
        >
          {habitat}
        </Chip>
      ))}
    </div>
  )
}
