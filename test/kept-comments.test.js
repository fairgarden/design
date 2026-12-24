import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'

import { answerComments, begunComment, forgetComment, keepComment, keepUntilPosted, listenForWords, sendComment, settleComment, spokenFor } from '../src/content/comments/kept.ts'

/*
 * What becomes of words somebody has begun and sent [D283], whether or not
 * the box they were in is still there to hear of it. The boxes themselves are
 * in the docs' app/commenting/test.ts.
 */
beforeEach(() => forgetComment())

/** An answer, given when the test says so. */
function later() {
  let [take, refuse] = []
  const answer = new Promise((resolve, reject) => ([take, refuse] = [resolve, reject]))
  return { answer, take, refuse }
}

test('words are begun until they are sent, and dropped once they are taken', () => {
  keepComment('a', 'One')
  assert.equal(begunComment('a'), 'One')
  const sent = sendComment('a', 'One')
  assert.equal(begunComment('a'), undefined)
  settleComment(sent, false)
  assert.equal(begunComment('a'), undefined)
  // An empty box is nothing begun.
  keepComment('a', 'Two')
  keepComment('a', '  ')
  assert.equal(begunComment('a'), undefined)
})

/** A box on the page under a name, which says what it is given. */
function boxOf(name, value = '') {
  const box = { name, value, given: [], read: () => box.value, giveBack: (words) => box.given.push(words) }
  return Object.assign(box, { gone: listenForWords(box) })
}

test('refused, they are begun again, and back in a box that has come since', () => {
  const sent = sendComment('a', 'One')
  const [box, other] = [boxOf('a'), boxOf('b')]
  settleComment(sent, true)
  assert.equal(begunComment('a'), 'One')
  assert.deepEqual([box.given, other.given], [['One'], []])
  // Told twice, it is over the first time.
  const again = sendComment('a', 'One')
  settleComment(again, false)
  settleComment(again, true)
  assert.equal(begunComment('a'), undefined)
  box.gone()
  settleComment(sendComment('a', 'Two'), true)
  assert.deepEqual(box.given, ['One'])
  other.gone()
})

test('words written in another box meanwhile are begun of their own, and none are lost if the others come back', () => {
  let sent = sendComment('a', 'One')
  keepComment('a', 'Two')
  settleComment(sent, false)
  assert.equal(begunComment('a'), 'Two')
  sent = sendComment('a', 'Two')
  const box = boxOf('a')
  keepComment('a', 'Three')
  settleComment(sent, true)
  assert.equal(begunComment('a'), 'Two\n\nThree')
  assert.deepEqual(box.given, ['Two\n\nThree'])
  box.gone()
})

test('put right in the box they were sent from, they are what is in it, refused or not', () => {
  const box = boxOf('a', 'To high')
  let sent = sendComment('a', 'To high')
  keepComment('a', 'Too high')
  settleComment(sent, true)
  assert.equal(begunComment('a'), 'Too high')
  // Left as they were, they are kept again, and the box has them still.
  sent = sendComment('a', 'Too high')
  settleComment(sent, true)
  assert.equal(begunComment('a'), 'Too high')
  assert.deepEqual(box.given, [])
  // So they are with the box gone since: nobody began anything else.
  sent = sendComment('a', 'To high')
  keepComment('a', 'Too high')
  box.gone()
  settleComment(sent, true)
  assert.equal(begunComment('a'), 'Too high')
  listenForWords(box)
  // Emptied since, it holds something else.
  sent = sendComment('a', 'Too high')
  keepComment('a', '')
  keepComment('a', 'Another')
  settleComment(sent, true)
  assert.equal(begunComment('a'), 'Too high\n\nAnother')
  // And so does one that was drawn anew.
  sent = sendComment('a', 'One')
  box.gone()
  const next = boxOf('a')
  settleComment(sent, true)
  assert.deepEqual(next.given, ['One'])
  next.gone()
})

test('two on their way under one name, and both refused: neither is lost', () => {
  const [one, box] = [sendComment('a', 'One', true), boxOf('a', 'Two')]
  let two = sendComment('a', 'Two', true)
  settleComment(one, true)
  assert.deepEqual(box.given, ['One'])
  settleComment(two, true)
  assert.equal(begunComment('a'), 'One\n\nTwo')
  // Put right in between, the second is as it is in the box.
  forgetComment()
  const first = sendComment('a', 'One', true)
  box.gone()
  listenForWords(box)
  two = sendComment('a', 'Two', true)
  keepComment('a', 'Two, put right')
  settleComment(first, true)
  settleComment(two, true)
  assert.equal(begunComment('a'), 'One\n\nTwo, put right')
  box.gone()
})

test('those that come back are in the order they were sent, whichever is first, and before what was written since', () => {
  const orders = [[0, 1, 2], [2, 1, 0], [1, 2, 0], [2, 0, 1]]
  for (const order of orders) {
    forgetComment()
    const sent = ['One', 'Two', 'Three'].map((words) => sendComment('a', words, true))
    keepComment('a', 'Four')
    for (const at of order) settleComment(sent[at], true)
    assert.equal(begunComment('a'), 'One\n\nTwo\n\nThree\n\nFour', order.join())
  }
  // Written on, one that came back can't be told from what is new: the next is before both, and nothing is lost.
  forgetComment()
  const [one, two] = ['One', 'Two'].map((words) => sendComment('a', words, true))
  settleComment(one, true)
  keepComment('a', 'One and more')
  settleComment(two, true)
  assert.equal(begunComment('a'), 'Two\n\nOne and more')
})

test('an empty box sends nothing, and leaves what is on its way under its name alone', () => {
  sendComment('a', 'One')
  for (const told of [false, true]) sendComment('a', ' ', told)
  answerComments('a', true)
  assert.equal(begunComment('a'), 'One')
})

test('a box on the page is told that its words are forgotten', () => {
  const told = []
  const stop = ['a', 'b'].map((name) => listenForWords({ name, read: () => '', giveBack() {}, forget: () => told.push(name) }))
  forgetComment('a')
  assert.deepEqual(told, ['a'])
  forgetComment()
  assert.deepEqual(told, ['a', 'a', 'b'])
  for (const one of stop) one()
})

test('an error seen by a later box is an answer to what an earlier one sent, and a form that starts again one too', () => {
  sendComment('a', 'One')
  answerComments('a', true)
  assert.equal(begunComment('a'), 'One')
  sendComment('a', 'One')
  answerComments('a', false)
  answerComments('a', true)
  assert.equal(begunComment('a'), undefined)
  // Of two sent one after the other, an error is about the last.
  sendComment('a', 'One')
  sendComment('a', 'Two')
  answerComments('a', true)
  assert.equal(begunComment('a'), 'Two')
})

test('an action round them knows how it went, and nobody guesses for it', async () => {
  const { answer, take } = later()
  keepComment('a', 'One')
  const posting = keepUntilPosted('a', () => answer)()
  assert.equal(spokenFor('a').words, 'One')
  answerComments('a', true)
  assert.equal(begunComment('a'), undefined)
  take({ error: 'No.' })
  assert.deepEqual(await posting, { error: 'No.' })
  assert.equal(begunComment('a'), 'One')

  await keepUntilPosted('a', async () => ({}))()
  assert.equal(begunComment('a'), undefined)
  assert.equal(spokenFor('a'), undefined)

  // Words the app put in the box are begun by nobody, and are not lost for that.
  const box = boxOf('a', 'As it was')
  await keepUntilPosted('a', async () => ({ error: 'No.' }))()
  assert.equal(begunComment('a'), 'As it was')
  box.gone()
})

test('an action that throws has refused them, unless it leads somewhere else', async () => {
  const fails = (error) => keepUntilPosted('a', async () => Promise.reject(error))
  keepComment('a', 'One')
  await assert.rejects(fails(new Error('Offline')))
  assert.equal(begunComment('a'), 'One')
  // As Next.js has an action that redirects.
  await assert.rejects(fails(Object.assign(new Error('NEXT_REDIRECT'), { digest: 'NEXT_REDIRECT;replace;/thanks;303;' })))
  assert.equal(begunComment('a'), undefined)
  // And one that throws before it has asked anybody.
  keepComment('a', 'Two')
  await assert.rejects(
    keepUntilPosted('a', () => {
      throw new Error('No form')
    })()
  )
  assert.equal(begunComment('a'), 'Two')
})

test('an app can say what a refusal is, and has the arguments and the answer as they are', async () => {
  keepComment('a', 'One')
  const post = keepUntilPosted('a', async (one, two) => one + two, (answer) => answer === 3)
  assert.equal(await post(1, 2), 3)
  assert.equal(begunComment('a'), 'One')
  assert.equal(await post(2, 2), 4)
  assert.equal(begunComment('a'), undefined)
})

test('forgotten words stay so, though they are refused after', async () => {
  const { answer, take } = later()
  keepComment('a', 'One')
  keepComment('b', 'Two')
  const posting = keepUntilPosted('a', () => answer)()
  forgetComment('a')
  take({ error: 'No.' })
  await posting
  assert.equal(begunComment('a'), undefined)
  assert.equal(begunComment('b'), 'Two')
  forgetComment()
  assert.equal(begunComment('b'), undefined)
})

test('a box with no name for its words keeps nothing', () => {
  const sent = sendComment(undefined, 'One')
  settleComment(sent, true)
  assert.equal(sent.refused, undefined)
})
