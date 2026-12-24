'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Comment, CommentComposer, CommentThread } from '@fairgarden/design/content/comments'
import { useToastManager } from '@fairgarden/design/feedback/toast'
import { DockedPanel } from '@fairgarden/design/overlays/docked-panel'
import styles from './notes.module.css'

const beds = ['Bed 1, tomatoes', 'Bed 2, beans', 'Bed 3, squash']

/** What was noted of one bed, while the list of them stays in use: press another, and the panel is about that. */
export function DockedPanelNotes() {
  const toasts = useToastManager()
  const [bed, setBed] = React.useState<string | null>(null)
  const [notes, setNotes] = React.useState<{ bed: string; words: string }[]>([{ bed: beds[2], words: 'Powdery mildew on two leaves.' }])
  return (
    <>
      <ul className={styles.beds}>
        {beds.map((name) => (
          <li key={name} className={styles.bed}>
            {name}
            <Button variant="outline" size="sm" icon="comment" aria-expanded={bed === name} onClick={() => setBed(name)}>
              Notes on {name.split(',')[0]}
            </Button>
          </li>
        ))}
      </ul>
      <DockedPanel
        open={bed !== null}
        onOpenChange={() => setBed(null)}
        title={`Notes on ${bed}`}
        closeLabel="Close"
        about={bed ?? undefined}
        actions={
          <Button variant="outline" size="sm" onClick={() => toasts.add({ title: `Watering of ${bed} is noted.` })}>
            Watered Today
          </Button>
        }
      >
        <div className={styles.notes}>
          <CommentThread aria-label="Notes">
            {notes
              .filter((note) => note.bed === bed)
              .map(({ words }) => (
                <Comment
                  key={words}
                  author="Maya Ortiz"
                  actions={
                    <Button variant="text" size="sm" icon="check" onClick={() => setNotes((all) => all.filter((note) => note.words !== words))}>
                      Done
                    </Button>
                  }
                >
                  <p>{words}</p>
                </Comment>
              ))}
          </CommentThread>
          <CommentComposer
            label="A note"
            submitLabel="Add Note"
            rows={2}
            keepAs={`note ${bed}`}
            onSubmit={(words) => setNotes((all) => [...all, { bed: bed!, words }])}
          />
        </div>
      </DockedPanel>
    </>
  )
}
