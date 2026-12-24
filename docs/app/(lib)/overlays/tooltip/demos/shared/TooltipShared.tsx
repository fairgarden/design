'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import {
  createTooltipHandle,
  Tooltip,
  TooltipPopup,
  TooltipProvider,
  TooltipTrigger,
} from '@fairgarden/design/overlays/tooltip'
import styles from './shared.module.css'

const rules = [
  { name: 'Water before 10 or after 6.', id: 'water' },
  { name: 'Close the gate behind you.', id: 'gate' },
  { name: 'Take home what you brought.', id: 'home' },
]

const commentOn = createTooltipHandle<{ rule: string }>()

/** One tooltip for every button of its kind: each trigger says what it is about in its payload. */
export function TooltipShared() {
  const [about, setAbout] = React.useState<string>()
  return (
    <TooltipProvider>
      <ul className={styles.rules}>
        {rules.map(({ name, id }) => (
          <li key={id} className={styles.rule}>
            {name}
            <TooltipTrigger
              handle={commentOn}
              payload={{ rule: name }}
              render={
                <Button iconOnly icon="add_comment" variant="text" size="sm" onClick={() => setAbout(name)}>
                  Comment on “{name}”
                </Button>
              }
            />
          </li>
        ))}
      </ul>
      <p role="status">{about ? `A comment on “${about}”` : null}</p>
      <Tooltip handle={commentOn}>
        {({ payload }) => <TooltipPopup side="right">Comment on “{payload?.rule}”</TooltipPopup>}
      </Tooltip>
    </TooltipProvider>
  )
}
