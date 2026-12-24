/*
 * What somebody has begun to write and not sent, by the name it is kept
 * under, for as long as the page lives: a panel that is closed over it, or a
 * thread they looked away from, gives it back. In the browser's memory only:
 * nothing is stored, and the server never writes here.
 *
 * It is tied to the sending and not to the box, which can be gone by the time
 * there is an answer. Words leave as something sends them, and not as their
 * form is submitted: an app can stop that, and has then sent nothing. They
 * come back only if they are refused.
 */
const kept = new Map<string, string>()

/** Words on their way. */
export interface Sent {
  /** What they are kept under, if they are. */
  readonly name?: string
  readonly words: string
  /** Its place among all that were sent. */
  readonly at?: number
  /** Whether whoever sends them says how it went; else the box they came from sees it, or a later one of that name. */
  told?: boolean
  /** The box they were sent from no longer has them: it was emptied, or given others, or went with nothing written in it since. What is in one now is something else, and not these words put right. */
  left?: boolean
  /** They came back. */
  refused?: boolean
}

/** Those nobody has had an answer for. */
const underWay = new Set<Sent>()
let count = 0

/** Those that came back under a name, in the order they were sent: they stand before what was written since. */
const returned = new Map<string, Sent[]>()
const GAP = '\n\n'

/** A box on the page, by its name. */
interface Box {
  readonly name: string
  read: () => string
  giveBack: (words: string) => void
  /** What is in it is not to be kept any more. */
  forget?: () => void
}
const boxes = new Set<Box>()

const isThere = (name: string) => [...boxes].some((box) => box.name === name)

/** What was begun under this name, if anything was. */
export const begunComment = (name: string): string | undefined => kept.get(name)

/** The box they were sent from no longer has them. */
const leave = (name: string) => {
  for (const sent of underWay) if (sent.name === name) sent.left = true
}

/** Nothing is begun under this name. */
const drop = (name: string) => {
  kept.delete(name)
  returned.delete(name)
}

/** Keep what is in the box now. An empty box is nothing begun. */
export function keepComment(name: string, words: string): void {
  if (words.trim() !== '') {
    kept.set(name, words)
    return
  }
  drop(name)
  leave(name)
}

/** What is being sent under a name, by whoever will say how it goes. */
export const spokenFor = (name: string): Sent | undefined => [...underWay].findLast((sent) => sent.name === name && sent.told)

/** They are sent: no longer something begun, and not dropped either. An empty box has sent nothing, whatever is on its way under its name. */
export function sendComment(name: string | undefined, words: string, told = false): Sent {
  if (name === undefined || words.trim() === '') return { words }
  // Of an earlier one that nobody speaks for, nobody can say any more how it went.
  for (const sent of [...underWay]) if (sent.name === name && !sent.told) underWay.delete(sent)
  drop(name)
  const sent: Sent = { name, words, at: (count += 1), told, left: !isThere(name) }
  underWay.add(sent)
  return sent
}

/** All that is begun under a name with some that came back: those in the order they were sent, and then what was written since. */
function withThem(sent: Sent, since: string | undefined): string {
  if (since === undefined) return sent.words
  const head = (returned.get(sent.name!) ?? []).flatMap(({ at, words }) => (at! < sent.at! ? [words] : [])).join(GAP)
  const rest = since.slice(head.length)
  // Unless somebody has written in those since: nothing says then where they end.
  const isHead = head !== '' && since.startsWith(head) && (rest === '' || rest.startsWith(GAP))
  return isHead ? `${head}${GAP}${sent.words}${rest}` : `${sent.words}${GAP}${since}`
}

/** How that went. Refused, they are begun again: as they are now in the box they never left, or before anything written in one that was empty since. */
export function settleComment(sent: Sent, refused: boolean): void {
  const { name, words, left } = sent
  if (!underWay.delete(sent) || !refused || name === undefined) return
  sent.refused = true
  const since = kept.get(name)
  if (!left) {
    kept.set(name, since ?? words)
    return
  }
  // They take the place of others that are on their way from there, which are then no longer in it.
  if (since === undefined) leave(name)
  const all = withThem(sent, since)
  kept.set(name, all)
  returned.set(name, [...(returned.get(name) ?? []), sent].sort((one, other) => one.at! - other.at!))
  for (const box of boxes) if (box.name === name) box.giveBack(all)
}

/** What a box on the page sees of an answer, for words nobody else speaks for: an error under it, or its form starting again. */
export function answerComments(name: string, refused: boolean): void {
  for (const sent of [...underWay]) if (sent.name === name && !sent.told) settleComment(sent, refused)
}

/** A box is there under this name. Gives back what says that it is gone. */
export function listenForWords(box: Box): () => void {
  boxes.add(box)
  return () => {
    boxes.delete(box)
    // Words that were put right in it are the ones to come back to.
    if (!kept.has(box.name)) leave(box.name)
  }
}

/** Whether an answer says that something was wrong: `{ error }`, as an action for `useActionState` has it. */
const saysError = (answer: unknown): boolean => typeof answer === 'object' && answer !== null && 'error' in answer && Boolean(answer.error)

/** Next.js has an action that redirects throw, though it was done. */
const isRedirect = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'digest' in error && String(error.digest).startsWith('NEXT_REDIRECT')

/**
 * Around what posts the words kept under a name given to `keepAs`, for an app
 * whose box can be gone before the answer comes, or whose form has a handler
 * of its own: an action for `useActionState`, or a request. They are on their
 * way from the moment it is called, and dropped once it has taken them. If it
 * throws, or its answer has an `error`, they are kept again, and are back in
 * the box if one is there. A CommentComposer does this by itself.
 */
export function keepUntilPosted<Args extends unknown[], Answer>(
  name: string,
  post: (...args: Args) => Answer | Promise<Answer>,
  /** Whether an answer is a refusal. Default: whether it has an `error`. */
  isRefused: (answer: Answer) => boolean = saysError
): (...args: Args) => Promise<Answer> {
  return async (...args) => {
    const words = kept.get(name) ?? [...boxes].find((box) => box.name === name)?.read() ?? ''
    const sent = sendComment(name, words, true)
    try {
      const answer = await post(...args)
      settleComment(sent, isRefused(answer))
      return answer
    } catch (error) {
      settleComment(sent, !isRedirect(error))
      throw error
    }
  }
}

/**
 * Drops what was begun under a name given to `keepAs`; all of it, without a
 * name. Words that are being posted are forgotten too: they don't come back
 * if they are refused. A box that is on the page still has what is in it, for
 * as long as it is there. What is posted is dropped by itself: call this for
 * an app's own "Discard", and as somebody signs out.
 */
export function forgetComment(name?: string): void {
  const isIt = (one: string | undefined) => name === undefined || one === name
  for (const sent of [...underWay]) if (isIt(sent.name)) underWay.delete(sent)
  for (const one of [...kept.keys()]) if (isIt(one)) drop(one)
  for (const box of boxes) if (isIt(box.name)) box.forget?.()
}
