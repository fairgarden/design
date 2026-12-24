'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { useToastManager } from '@fairgarden/design/feedback/toast'
import { Dialog, DialogBody, DialogPopup, DialogTitle, DialogTrigger } from '@fairgarden/design/overlays/dialog'

/** One dialog that a `source` opens, and what the case is about. */
function Asks(props: { title: string; open: boolean; onOpenChange: (open: boolean) => void; source: React.RefObject<HTMLElement | null>; children?: React.ReactNode }) {
  const { title, children, ...rest } = props
  return (
    <Dialog {...rest}>
      {children}
      <DialogPopup>
        <DialogBody>
          <DialogTitle>{title}</DialogTitle>
        </DialogBody>
      </DialogPopup>
    </Dialog>
  )
}

/**
 * Rows whose own Remove button asks first, and is gone with the row once it is
 * answered. The source is a ref on the button, which React then empties, or
 * the button the press was on, which the ref holds on to.
 */
function Rows({ names, holds }: { names: string[]; holds: boolean }) {
  const [rows, setRows] = React.useState(names)
  const [asked, setAsked] = React.useState<string | null>(null)
  const [open, setOpen] = React.useState(false)
  const source = React.useRef<HTMLButtonElement | null>(null)
  return (
    <div>
      <ul>
        {rows.map((row) => (
          <li key={row}>
            {row}{' '}
            <Button
              ref={!holds && row === asked ? source : undefined}
              onClick={(event) => {
                if (holds) source.current = event.currentTarget
                setAsked(row)
                setOpen(true)
              }}
            >
              {`Remove ${row}`}
            </Button>
          </li>
        ))}
      </ul>
      <Button>{`Add After ${names.at(-1)}`}</Button>
      <Dialog open={open} onOpenChange={setOpen} source={source}>
        <DialogPopup>
          <DialogBody>
            <DialogTitle>{`Remove ${asked}?`}</DialogTitle>
            <Button
              onClick={() => {
                setRows(rows.filter((row) => row !== asked))
                setOpen(false)
              }}
            >
              Yes
            </Button>
          </DialogBody>
        </DialogPopup>
      </Dialog>
    </div>
  )
}

/** A dialog that stays on when the page it was opened from goes, as one in a layout does. */
function Kept() {
  const [open, setOpen] = React.useState(false)
  const [left, setLeft] = React.useState(false)
  const source = React.useRef<HTMLButtonElement>(null)
  return (
    <div>
      {left ? null : (
        <section aria-label="Old Page">
          <Button ref={source} onClick={() => setOpen(true)}>
            Ask Here
          </Button>
          <Button>Old Control</Button>
        </section>
      )}
      <Button onClick={() => setLeft(true)}>Next Page</Button>
      <Asks title="Kept" open={open} onOpenChange={setOpen} source={source} />
    </div>
  )
}

/** A dialog given another `source` while it is open. */
function Swapped() {
  const [open, setOpen] = React.useState(false)
  const [swapped, setSwapped] = React.useState(false)
  const first = React.useRef<HTMLButtonElement>(null)
  const second = React.useRef<HTMLButtonElement>(null)
  return (
    <div>
      <Button ref={first}>Source at First</Button>
      <Button ref={second}>Source Later On</Button>
      <Asks
        title="Swapped"
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (next) window.setTimeout(() => setSwapped(true), 100)
        }}
        source={swapped ? second : first}
      >
        <DialogTrigger>Swaps Its Source</DialogTrigger>
      </Asks>
    </div>
  )
}

/** Where the focus goes back to, for what no demo shows of a dialog's `source` [D274]. */
export function SourceCases() {
  const toasts = useToastManager()
  const [either, setEither] = React.useState(false)
  const [asked, setAsked] = React.useState(false)
  const [sent, setSent] = React.useState(false)
  const [tool, setTool] = React.useState(false)
  const [late, setLate] = React.useState(false)
  const [declined, setDeclined] = React.useState(false)
  const other = React.useRef<HTMLButtonElement>(null)
  const submit = React.useRef<HTMLButtonElement>(null)
  const second = React.useRef<HTMLButtonElement>(null)
  const lateOther = React.useRef<HTMLButtonElement>(null)
  const declinedOther = React.useRef<HTMLButtonElement>(null)

  return (
    <>
      {/* A dialog with a trigger that something else opens too. */}
      <Button ref={other} onClick={() => setEither(true)}>
        Something Else
      </Button>
      <Asks title="Either way" open={either} onOpenChange={setEither} source={other}>
        <DialogTrigger>Its Own Trigger</DialogTrigger>
      </Asks>

      {/* One the app opens a while after the press on its trigger. */}
      <Button ref={lateOther}>Not the Trigger</Button>
      <Asks title="Later" open={late} onOpenChange={(open) => window.setTimeout(() => setLate(open), open ? 300 : 0)} source={lateOther}>
        <DialogTrigger>Opens Later</DialogTrigger>
      </Asks>

      {/* One whose trigger the app does not answer. */}
      <Button ref={declinedOther} onClick={() => setDeclined(true)}>
        Answers
      </Button>
      <Asks title="Answered" open={declined} onOpenChange={(open) => open || setDeclined(false)} source={declinedOther}>
        <DialogTrigger>Never Answers</DialogTrigger>
      </Asks>

      {/* A source that is disabled by the time the dialog closes, with a toast that says why. */}
      <div>
        <Button ref={submit} disabled={sent} onClick={() => setAsked(true)}>
          Send Once
        </Button>
        <Button>Beside It</Button>
      </div>
      <Dialog open={asked} onOpenChange={setAsked} source={submit}>
        <DialogPopup>
          <DialogBody>
            <DialogTitle>Send it?</DialogTitle>
            <Button
              onClick={() => {
                setSent(true)
                toasts.add({ title: 'Sent', actions: [{ children: 'Take It Back' }] })
                setAsked(false)
              }}
            >
              Yes
            </Button>
          </DialogBody>
        </DialogPopup>
      </Dialog>

      {/* One that is gone. */}
      <Rows names={['Aster', 'Birch', 'Clover']} holds={false} />
      <Rows names={['Dahlia', 'Elder', 'Fern']} holds />

      {/* One that Tab does not reach, as all but one of a toolbar's buttons. */}
      <div role="toolbar" aria-label="Text">
        <Button>First Tool</Button>
        <Button ref={second} tabIndex={-1} onClick={() => setTool(true)}>
          Second Tool
        </Button>
      </div>
      <Kept />
      <Swapped />
      <Asks title="Its options" open={tool} onOpenChange={setTool} source={second} />
    </>
  )
}
