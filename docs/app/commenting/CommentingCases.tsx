'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { AnnotatedText, textParagraph, textSource, type TextRange } from '@fairgarden/design/content/annotated-text'
import { CommentComposer, CommentFields, forgetComment, keepUntilPosted } from '@fairgarden/design/content/comments'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { TextToolbar, TextToolbarButton } from '@fairgarden/design/navigation/text-toolbar'
import { DockedPanel } from '@fairgarden/design/overlays/docked-panel'
import styles from './commenting.module.css'
import type { CaseName } from './names'

const kinds = ['closes at once', 'closes when posted', 'action', 'stays', 'form', 'wrapped', 'plain', 'other', 'another form', 'two fields', 'asks first', 'settles', 'busy', 'busy form', 'another busy form', 'wrapped form', 'another wrapped form', 'busy handler', 'busy handler that closes'] as const

type Kind = (typeof kinds)[number]
interface Answer {
  error?: string
}

/** What was posted, and an answer to it when a test says so. */
interface Posting {
  /** Asks for an answer, and says whether it was taken. */
  post: (words: string) => Promise<boolean>
  /** Takes it at once. */
  take: (words: string) => void
  close: () => void
}

const words = (form: FormData) => String(form.get('body'))

/** An app's own form in the panel, which forgets how it went as the panel goes, and says it somewhere else than under the box: only the action knows. */
function WrappedForm({ post }: Posting) {
  const [state, act] = React.useActionState(
    keepUntilPosted('wrapped', async (_: Answer, form: FormData): Promise<Answer> => ((await post(words(form))) ? {} : { error: 'That was refused.' })),
    {}
  )
  return (
    <Form action={act}>
      <p>{state.error}</p>
      <CommentFields label="Your comment" submitLabel="Post" busyLabel="Posting" keepAs="wrapped" />
    </Form>
  )
}

/** An app that asks before it posts: the form is submitted, and stopped, with nothing wrong in it. */
function AskingForm({ post }: Posting) {
  const [asked, setAsked] = React.useState<string>()
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        setAsked(words(new FormData(event.currentTarget)))
      }}
    >
      <CommentFields label="Your comment" submitLabel="Post" keepAs="asks first" />
      {asked === undefined ? null : (
        <p>
          Post this to everybody? <Button onClick={() => void keepUntilPosted('asks first', post, (taken) => !taken)(asked)}>Yes, post it</Button>
        </p>
      )}
    </form>
  )
}

/** An app with a handler of its own, which says that it is busy, and nothing under the box of how it went. */
function BusyForm({ post }: Posting) {
  const [busy, setBusy] = React.useState(false)
  const [said, setSaid] = React.useState(false)
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault()
        const form = event.currentTarget
        setBusy(true)
        const taken = await post(words(new FormData(form)))
        setBusy(false)
        setSaid(!taken)
        if (taken) form.reset()
      }}
    >
      <CommentFields label="Your comment" submitLabel="Post" busyLabel="Posting" keepAs="busy" busy={busy} />
      {said ? <p>That was refused.</p> : null}
    </form>
  )
}

/** How a handler of an app's own is getting on: known over the panel, so it is still known once that has closed. */
interface Own extends Answer {
  busy: boolean
}

/** An app with a handler of its own, which says that it is busy, and under the box what was wrong; and resets the form or closes it. */
function HandledForm({ post, close, keepAs, closes, own, setOwn }: Posting & { keepAs: string; closes: boolean; own: Own; setOwn: (own: Own) => void }) {
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault()
        const form = event.currentTarget
        setOwn({ ...own, busy: true })
        const taken = await post(words(new FormData(form)))
        setOwn({ busy: false, error: taken ? undefined : 'That was refused.' })
        if (!taken) return
        if (closes) close()
        else form.reset()
      }}
    >
      <CommentFields label="Your comment" submitLabel="Post" busyLabel="Posting" keepAs={keepAs} busy={own.busy} error={own.error} />
    </form>
  )
}

/** An app that won't settle a thread over an answer somebody has begun: it stops the form, and takes them back to that. */
function SettlingForm({ post }: Posting) {
  const [said, setSaid] = React.useState(false)
  return (
    <div
      onSubmitCapture={(event) => {
        const { submitter } = event.nativeEvent as SubmitEvent
        const box = (event.target as HTMLFormElement).querySelector('textarea')
        if (submitter?.getAttribute('name') !== 'settle' || !box?.value) return
        event.preventDefault()
        event.stopPropagation()
        box.focus()
        setSaid(true)
      }}
    >
      <Form action={async (data) => void (await post(words(data)))}>
        <CommentFields label="Your comment" submitLabel="Post" keepAs="settles">
          <Button type="submit" name="settle" formNoValidate>
            Settle
          </Button>
        </CommentFields>
      </Form>
      {said ? <p>Post your answer first.</p> : null}
    </div>
  )
}

/** As an app has round its pages: what throws in them is drawn as this, until somebody tries again. */
class Broken extends React.Component<{ children: React.ReactNode }, { broken: boolean }> {
  state = { broken: false }

  static getDerivedStateFromError() {
    return { broken: true }
  }

  render() {
    if (!this.state.broken) return this.props.children
    return <Button onClick={() => this.setState({ broken: false })}>Try again</Button>
  }
}

/** Every way to post a comment from a panel, each answered by a press on the page. */
function PostingCase() {
  const [open, setOpen] = React.useState<Kind | null>(null)
  const [posted, setPosted] = React.useState<string[]>([])
  const waiting = React.useRef<((taken: boolean) => void)[]>([])
  const take = (one: string) => setPosted((all) => [...all, one])
  const posting: Posting = {
    take,
    close: () => setOpen(null),
    post: async (one) => {
      const taken = await new Promise<boolean>((answer) => waiting.current.push(answer))
      if (taken) take(one)
      return taken
    },
  }
  const { post, close } = posting
  const [form, act, pending] = React.useActionState(async (_: Answer, data: FormData): Promise<Answer> => ((await post(words(data))) ? {} : { error: 'That was refused.' }), {})
  const [wrapped, actWrapped] = React.useActionState(
    async (_: Answer, data: FormData): Promise<Answer> => ((await keepUntilPosted(open ?? '', post, (taken) => !taken)(words(data))) ? {} : { error: 'That was refused.' }),
    {}
  )
  const [plain, actPlain] = React.useActionState(async (_: Answer, data: FormData): Promise<Answer> => ((await post(words(data))) ? {} : { error: 'That was refused.' }), {})
  const box = { label: 'Your comment', submitLabel: 'Post', busyLabel: 'Posting' }
  const [own, setOwn] = React.useState<Own>({ busy: false })
  return (
    <main className={styles.page}>
      <div className={styles.row}>
        {kinds.map((kind) => (
          <Button key={kind} variant="outline" size="sm" onClick={() => setOpen(kind)}>
            Open {kind}
          </Button>
        ))}
      </div>
      <div className={styles.row}>
        <Button size="sm" onClick={() => waiting.current.shift()?.(true)}>
          Take it
        </Button>
        <Button size="sm" onClick={() => waiting.current.shift()?.(false)}>
          Refuse it
        </Button>
        <Button size="sm" onClick={() => forgetComment()}>
          Forget all
        </Button>
      </div>
      <p role="log" aria-label="Posted">
        {posted.join(', ')}
      </p>
      <DockedPanel open={open !== null} onOpenChange={close} about={open ?? undefined} title="New comment" closeLabel="Close" initialFocus="field">
        {open === 'closes at once' ? (
          <CommentComposer
            {...box}
            keepAs="at once"
            onSubmit={(one) => {
              take(one)
              close()
            }}
          />
        ) : null}
        {open === 'closes when posted' ? (
          <CommentComposer
            {...box}
            keepAs="when posted"
            onSubmit={async (one) => {
              if (await post(one)) close()
            }}
          />
        ) : null}
        {open === 'action' ? (
          <Broken>
            <CommentComposer
              {...box}
              keepAs="action"
              action={async (data) => {
                if (!(await post(words(data)))) throw new Error('Refused')
                close()
              }}
            />
          </Broken>
        ) : null}
        {open === 'two fields' ? (
          <Form action={async (data) => void (await post(words(data)))}>
            <CommentFields {...box} keepAs="two fields">
              <Field name="section">
                <FieldLabel>Section</FieldLabel>
                <Input required />
                <FieldError>Say which section it is about.</FieldError>
              </Field>
            </CommentFields>
          </Form>
        ) : null}
        {/* Two in one place, told apart by their names alone. */}
        {open === 'stays' || open === 'other' ? (
          <CommentComposer
            {...box}
            keepAs={open}
            onSubmit={async (one) => {
              if (!(await post(one))) throw new Error('Refused')
            }}
          />
        ) : null}
        {open === 'form' || open === 'another form' ? (
          <Form action={act}>
            <CommentFields {...box} keepAs={open} error={form.error} />
          </Form>
        ) : null}
        {open === 'wrapped' ? <WrappedForm {...posting} /> : null}
        {open === 'asks first' ? <AskingForm {...posting} /> : null}
        {open === 'busy' ? <BusyForm {...posting} /> : null}
        {/* Two again, in one form whose state is kept over the panel: what is posted from one can be answered with the other there. */}
        {open === 'busy form' || open === 'another busy form' ? (
          <Form action={act}>
            <CommentFields {...box} keepAs={open} busy={pending} error={form.error}>
              <Button type="reset">Throw away</Button>
            </CommentFields>
          </Form>
        ) : null}
        {open === 'wrapped form' || open === 'another wrapped form' ? (
          <Form action={actWrapped}>
            <CommentFields {...box} keepAs={open} error={wrapped.error} />
          </Form>
        ) : null}
        {open === 'busy handler' || open === 'busy handler that closes' ? (
          <HandledForm {...posting} keepAs={open} closes={open === 'busy handler that closes'} own={own} setOwn={setOwn} />
        ) : null}
        {open === 'settles' ? <SettlingForm {...posting} /> : null}
        {open === 'plain' ? (
          <Form action={actPlain}>
            <CommentFields {...box} required={false} error={plain.error} />
          </Form>
        ) : null}
      </DockedPanel>
    </main>
  )
}

/** A box whose value the app holds: its `defaultValue` follows it. */
function HeldBox() {
  const [value, setValue] = React.useState('')
  return <Input multiline rows={2} aria-label="Held by the app" value={value} onChange={(event) => setValue(event.currentTarget.value)} />
}

/** A button that takes itself away, with a state the panel doesn't know. */
function Settle() {
  const [settled, setSettled] = React.useState(false)
  return settled ? <p>Settled.</p> : <Button onClick={() => setSettled(true)}>Settle</Button>
}

/** Two panels, and what can be in one. */
function PanelsCase() {
  const [first, setFirst] = React.useState(false)
  const [second, setSecond] = React.useState(false)
  return (
    <main className={styles.page}>
      <div className={styles.row}>
        <Button onClick={() => setFirst(true)}>Open first</Button>
        <Button onClick={() => setSecond(true)}>Open second</Button>
      </div>
      <DockedPanel open={first} onOpenChange={setFirst} title="First" closeLabel="Close first">
        <Settle />
        <HeldBox />
        <CommentFields label="Given back" submitLabel="Post" defaultValue="What the server gave back" error="That was refused." />
      </DockedPanel>
      <DockedPanel open={second} onOpenChange={setSecond} title="Second" closeLabel="Close second">
        <CommentComposer label="Kept" submitLabel="Post" keepAs="second" onSubmit={() => {}} />
      </DockedPanel>
    </main>
  )
}

const rules = ['Members water by hand in the early morning.', 'Dues are $25 a season. They are due on May 1.']

/** A text to select words of, and every range it gave, in order. */
function Text({ name }: { name: string }) {
  const [heard, setHeard] = React.useState<string[]>([])
  return (
    <AnnotatedText onRangeChange={(range: TextRange | null) => setHeard((all) => [...all, range?.words.replaceAll('\n\n', ' / ') ?? 'nothing'])}>
      <TextToolbar label={`Tools for ${name}`} hint="Select some words." status="You selected some.">
        <TextToolbarButton icon="add_comment">Comment on {name}</TextToolbarButton>
      </TextToolbar>
      <div {...textSource(name)}>
        {rules.map((rule, index) => (
          <p key={rule} {...textParagraph(index)}>
            {rule}
          </p>
        ))}
      </div>
      <ol aria-label={`Heard of ${name}`}>
        {heard.map((one, index) => (
          <li key={index}>{one}</li>
        ))}
      </ol>
    </AnnotatedText>
  )
}

function TextCase({ several = false }: { several?: boolean }) {
  return (
    <main className={styles.page}>
      <p id="before">
        Before the text. <button type="button">One button</button> <button type="button">Another button</button>
      </p>
      <Text name="rules" />
      {several ? <Text name="notes" /> : null}
      <p id="after">After the text.</p>
    </main>
  )
}

/** An editor as far as the toolbar goes: it has a selection of its own, and says only whether there is one. */
function EditorCase() {
  const box = React.useRef<HTMLDivElement>(null)
  const [selected, setSelected] = React.useState(false)
  const [did, setDid] = React.useState<string>()
  React.useEffect(() => {
    const changed = () => {
      const selection = document.getSelection()
      setSelected(selection?.isCollapsed === false && box.current!.contains(selection.anchorNode))
    }
    document.addEventListener('selectionchange', changed)
    return () => document.removeEventListener('selectionchange', changed)
  }, [])
  return (
    <main className={styles.page}>
      <div>
        <TextToolbar
          label="Formatting"
          hint="Select words to format them."
          status="You can format what you selected."
          active={selected}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && !event.defaultPrevented) box.current!.focus()
          }}
        >
          <TextToolbarButton icon="edit" onAction={(range) => setDid(`Bold: ${String(range)}, ${document.getSelection()}`)}>
            Bold
          </TextToolbarButton>
          <TextToolbarButton icon="link" disabled={(range) => range === null}>
            Link
          </TextToolbarButton>
        </TextToolbar>
        <div ref={box} role="textbox" aria-label="The note" aria-multiline="true" contentEditable suppressContentEditableWarning>
          Members water by hand.
        </div>
      </div>
      <p role="log">{did}</p>
    </main>
  )
}

export function CommentingCases({ name }: { name: CaseName }) {
  switch (name) {
    case 'posting':
      return <PostingCase />
    case 'panels':
      return <PanelsCase />
    case 'text':
      return <TextCase />
    case 'texts':
      return <TextCase several />
    case 'editor':
      return <EditorCase />
  }
}
