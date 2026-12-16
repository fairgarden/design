import { Fragment } from 'react'
import { Icon } from '@fairgarden/design/foundations/icon'
import { iconNames } from '@fairgarden/design/icons/paths'
import styles from './inventory.module.css'

export function IconInventory() {
  return (
    <ul className={styles.grid}>
      {iconNames.map((name) => (
        <li key={name} className={styles.cell}>
          <Icon name={name} size="tag" />
          {/* A name may break after an underscore where its column is narrow. */}
          <code className={styles.name}>
            {name.split('_').map((part, index) => (
              <Fragment key={index}>
                {index > 0 ? (
                  <>
                    _<wbr />
                  </>
                ) : null}
                {part}
              </Fragment>
            ))}
          </code>
        </li>
      ))}
    </ul>
  )
}
