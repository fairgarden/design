// The punctuation of Markdown, typed with plain keys and shown as the GPO Style Manual has it.
//
// Markdown stays easy to write and to search: the keys of a keyboard are enough. While a page is
// compiled, this remark plug-in puts the real characters in their place:
//
//   "don't"                        “don’t”
//   'no'" at the end               ’ and ” with a thin space between them (rule 8.137)
//   3-5, 2020-2025, May-June       3–5, 2020–2025, May–June (8.76, 8.77)
//   9 a.m. - 5 p.m., $2.50-$4      9 a.m.–5 p.m., $2.50–$4
//   May 3 - June 12                May 3 – June 12
//   the gate -- the north one      the gate—the north one (8.64); so does a single hyphen, unless
//                                  figures at both its sides could make it a range
//   ...                            …
//   4 x 4                          4×4 (10.3)
//   -4 degrees, CO2                −4 degrees, CO₂ (12.15)
//   5 px, 9 a.m., § 12             the same, with a space that never breaks (9.56, 10.6)
//
// What is typed as the real character already is fine too. A backslash keeps a key as it is, as in
// 3\-5 or \"; so do code, a key in <kbd>, a web or email address, and a number that a hyphen belongs
// to, such as 3166-1, 2027-04, 212-555-0100, or Resolution 2026-27. Besides the text of a page it
// turns the title, description, and alternative text of the page, of a picture, and of a component
// in it. A heading keeps the address it has without the plug-in.
//
// Name the plug-in after the others of the compiler:
//
//   additionalRemarkPlugins: ['@fairgarden/design/vale/remark-punctuation.mjs']
//
// It is for words of your own. Never run it over somebody else's, such as an organization's bylaws.

/** Stands for code, a picture, an address, or an expression: something a mark can sit beside. */
const THING = '\uFFFC'
/** Fills the place of a character that is left out, until the text is back in its nodes. */
const GONE = '\uFFFF'

/** What an opening mark can follow, besides the start of the text. */
const BEFORE_OPENING = /[\s([{<=—–\-/“‘]/
/** Words that begin with an apostrophe, for the letters that are left out. */
const SHORTENED = /^(?:\d\ds?|tis|twas|til|em|cause|n|phone|round|bout)\b/i

/**
 * A curly mark for each straight one, in its place. A mark right after a number with nothing open
 * is a measure, as in 6' 2" or 4'x8', and stays.
 */
function curlyMarks(text) {
  let shown = ''
  let isOpen = false
  let isInnerOpen = false
  for (let at = 0; at < text.length; at += 1) {
    const mark = text[at]
    const before = shown[at - 1] ?? ' '
    const after = text[at + 1] ?? ' '
    const canOpen = BEFORE_OPENING.test(before)
    if (mark === '"') {
      if (canOpen && (!isOpen || /\w/.test(after))) {
        shown += '“'
        isOpen = true
      } else if (!isOpen && /\d/.test(before)) {
        shown += mark
      } else {
        shown += '”'
        isOpen = false
      }
    } else if (mark === "'") {
      const rest = text.slice(at + 1).split(isOpen ? /["”]/ : /\n\n/, 1)[0]
      if (canOpen && /\S/.test(after) && !SHORTENED.test(rest) && /[^\s']'(?!\w)/.test(rest)) {
        shown += '‘'
        isInnerOpen = true
      } else if (!isInnerOpen && /\d/.test(before) && (!/[a-z]/i.test(after) || /^x ?\d/i.test(rest))) {
        shown += mark
      } else {
        shown += '’'
        if (!/\w/.test(after)) isInnerOpen = false
      }
    } else {
      if (mark === '“') isOpen = true
      if (mark === '”') isOpen = false
      shown += mark
    }
  }
  return shown
}

/** A web address, an email address, or a domain. Punctuation at its end isn't a part of it. */
const ADDRESS =
  /(?:\b[a-z][a-z\d+.-]*:\/\/|\bwww\.|\bmailto:)[^\s<>]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\b[a-z\d][a-z\d-]*(?:\.[a-z\d-]+)*\.(?:com|org|net|edu|gov|io|app|dev|garden|nyc|us)\b(?:\/[^\s<>]*)?/gi

const MONTH =
  '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)'
const DAY =
  '(?:Mon(?:day)?|Tue(?:s(?:day)?)?|Wed(?:nesday)?|Thu(?:r(?:s(?:day)?)?)?|Fri(?:day)?|Sat(?:urday)?|Sun(?:day)?)'
/** Two months, or two days of the week: May-June, Mon - Fri. */
const NAME_RANGE = new RegExp(`(?<=\\b${MONTH}\\.?)\\s?[-–]\\s?(?=${MONTH}\\b)|(?<=\\b${DAY}\\.?)\\s?[-–]\\s?(?=${DAY}\\b)`, 'g')
/** Two letters, in their order, so that "Appendix B - A list" is none: A - F, A-Z. */
const LETTER_RANGE = /(?<=(?<![\w-])([A-HJ-Z]))\s-\s(?=([A-HJ-Z])(?![\w-]))|(?<=(?<![\w-])A)-(?=Z(?![\w-]))/g
/** A time has a colon, or "a.m." or "p.m.", at one end at least. */
const TIME = '(?:\\d{1,2}(?::\\d\\d)?(?: ?(?:[ap]\\.?m|[AP]M)\\b\\.?)?|noon|midnight)'
/**
 * Between two dates of a month or a season with a day or a year, or of a day with a time, the dash
 * keeps its spaces.
 */
const DATE = `(?:${MONTH}\\.? (?:\\d{1,2}(?:, \\d{4})?|\\d{4})|(?:[Ss]pring|[Ss]ummer|[Ff]all|[Aa]utumn|[Ww]inter) \\d{4}|${DAY}\\.?,? ${TIME})`
const DATE_RANGE = new RegExp(`(?<=\\b${DATE}\\s)-(?=\\s(?:${DAY}\\.?, )?${DATE}(?!\\d))`, 'g')
/** A date and its hour are no range: May 5 - 3 p.m. */
const DATE_AND_TIME = new RegExp(`(?<=\\b${MONTH}\\.? \\d{1,2}(?:, \\d{4})?)\\s-\\s(?=(${TIME}))`, 'gi')
const TIME_RANGE = new RegExp(`(?<=(?<![\\w./:#+–-])(${TIME}))\\s?-\\s?(?=(${TIME})(?![\\w/:–-]|\\.\\d))`, 'gi')
const isTime = (typed) => /:|m/i.test(typed) || typed === 'noon'

const UNIT = '(?:px|r?em|pt|dpi|ms|s|min|h|[mck]?m|in(?! [a-z])|ft|yd|mi|[mk]?g|lb|oz|m?L|[kKMGT]B|[kMG]?Hz|k?Wh?|°[CF])'
const UNIT_AFTER = new RegExp(`^ ${UNIT}(?![\\w'’-])`)

/** A word before a number that is the name of one thing: a hyphen in it stays. */
const NAMED =
  '(?:ISO|ANSI|RFC|Nos?\\.|#|[Rr]esolution|[Rr]ule|[Dd]ocket|[Ss]uite|[Uu]nit|[Aa]partment|[Aa]pt\\.|[Ll]aw|[Oo]rdinance|[Ii]nvoice|[Aa]ccount|[Cc]ode|[Nn]umber|[Ss]ection|[Aa]rticle|[Pp]olicy|[Rr]oute|[Hh]ighway|[Ee]xtension|[Ee]xt\\.|[Vv]ersion|Case|Permit|Bill|Form|Model|Lot|Block|Title|Part)'
const FIGURE = '[$£€]?\\d{1,4}(?:,\\d{3})*(?:\\.\\d+)?[%°]?'
/** The first figure is the name of one thing, and the second counts what comes after: Step 1 - 5 minutes. */
const COUNTED_THING = [/\b(?:Step|Plot|Room|Bed|Lot|Day|Week|Phase|Chapter|Unit|Level|Row|Table|Page|Part|Section|Question|Item|Group|Grade|Floor|Gate|Stage|Round|Zone|Block) \d+$/, /^\s-\s\d+ [a-z]/]
/** Figures with a hyphen between them. Three after a name, as in a Boeing 747-800, are a part of it. */
const FIGURE_RANGE = new RegExp(
  `(?<=(?<![\\w./:#+–-])(?<!\\b${NAMED} )(?<![a-z,] (?!(?:${MONTH}|${DAY}) )[A-Z]\\w*[^s\\W] (?=\\d{3}\\b))(${FIGURE}))\\s?-\\s?(?=(${FIGURE})(?![\\w/–-]|[.,]\\d))`,
  'g'
)
const amount = (figure) => Number(figure.replace(/[$£€,%°]/g, ''))
/**
 * Two small figures, or a larger one after a smaller one, or a year and the end of another. A zero
 * in front is a part of a code or a date, and three figures before four are a telephone number.
 */
const isRange = (from, end, at, whole) => {
  if (/^0\d/.test(from) || /^0\d/.test(end)) return false
  if (/^\d{3}-\d{4}$/.test(`${from}-${end}`) && whole[at] === '-' && !UNIT_AFTER.test(whole.slice(at).replace(/^\s?-\s?\d+/, ''))) return false
  if (/^\d{4}$/.test(from) && /^\d\d$/.test(end)) return Number(end) > 19 && Number(from.slice(2)) < Number(end)
  if (COUNTED_THING[0].test(whole.slice(0, at)) && COUNTED_THING[1].test(whole.slice(at))) return false
  const isWhole = !/\./.test(from + end)
  return amount(from) < amount(end) || (isWhole && Math.max(amount(from), amount(end)) < 100)
}

/** The unit is at both ends, or the word before the number: 5 ft - 8 ft, $5M - $10M, Week 1 - Week 4. */
const UNIT_RANGE = new RegExp(`(?<=(?<![\\w./:#+–-])(${FIGURE}) ?([\\p{L}°]+\\.?))\\s?-\\s?(?=(${FIGURE}) ?\\2(?![\\p{L}\\d/–-]))`, 'gu')
const COUNTED_RANGE = /(?<=(?<![\w-])(\p{L}+) ?(\d+))\s-\s(?=\1 ?(\d+)(?![\w/–-]|\.\d))/gu
/** 5th - 8th, K - 5, 2025 - present, dawn - dusk. */
const OTHER_RANGE = /(?<=(?<!\w)\d+(?:st|nd|rd|th))\s?-\s?(?=\d+(?:st|nd|rd|th)\b)|(?<=(?<!\w)K)\s-\s(?=\d{1,2}(?![\w-]))|(?<=(?<![\w-])\d{4})\s?-\s?(?=(?:present|today|now)\b)|(?<=\b(?:dawn|sunrise))\s?-\s?(?=(?:dusk|sunset)\b)/gi
/** Figures at both sides that make none of these: whether it is a range or a break, only the writer knows. */
const UNSURE = new RegExp(
  `(?<=\\d\\S*|\\d (?:${UNIT}|(?:second|minute|hour|day|week|month|year|inche?|yard|mile|acre|gallon|pint|quart|cup|ounce|pound|ton|degree|cent|dollar|(?:kilo|centi|milli)?meter|(?:kilo)?gram|liter)s?|foot|feet|percent)\\.?)(?<!--)\\s+-\\s+(?=[$£€]?\\p{Lu}{0,3}\\d|${MONTH}\\.? \\d)|(?<=(?<!\\p{L})(\\p{L}+) \\d+)\\s+-\\s+(?=\\1 \\d)`,
  'gu'
)

/** What stands at the two sides of a break in a sentence. */
const BEFORE_BREAK = `[\\p{L}\\p{N}”’)\\].!?%°…${THING}]`
const AFTER_BREAK = `[\\p{L}\\p{N}“‘(\\[$${THING}]`
/** Two hyphens are always a break. One is, with a space at both sides, but not before a bracket. */
const BREAK = new RegExp(
  `(?<=\\S)\\s+(?:-{2,3}|—)(?:\\s+(?=\\S)|(?=["”’)]|$))|(?<=^)-{2,3}\\s+(?=\\S)|(?<=${BEFORE_BREAK})(?:-{2,3}|\\s+-\\s+(?![([]))(?=${AFTER_BREAK})|(?<=[a-z]{2}) – (?=[a-z]{2})`,
  'gu'
)

/** Between two sizes, with a space at both sides or at neither: 4 x 4, 2x2x4, 4'x8'. */
const BY =
  /(?<=(?:(?<![\w.])|\d['"′″]? ?[xX×] ?)\d+(?:\.\d+)?['"′″]?)(?<!(?<![\w.])0)(?<!\d-\d{4})(?: [xX×] |[xX×])(?=\d)/g
/** The formulas an author is likely to write. Any other word with a figure in it is a name. */
const FORMULA = /(?<![\w.-])(?:CO2|H2O2?|CH4|N2O|NO2|SO2|H2S|NH3|CaCO3|NaHCO3|H2SO4|HNO3|C6H12O6|Fe2O3|SiO2)(?![\w-])/g
const UNITS = new RegExp(`(?<=\\d) (?=${UNIT}(?![\\w'’-])|[ap]\\.m\\.)`, 'g')

/**
 * The text with its real punctuation. Every character keeps its place, or is `GONE`. `starts` has
 * the places where a piece of the page begins, such as a bold word: nothing is replaced across one.
 * `keep` has the places of the keys that stay as they are.
 */
function inPlace(text, starts = [], keep = []) {
  const whole = [...Array(text.length).keys()].map((at) => text[at])
  const kept = new Set(keep)
  for (const { 0: address, index } of text.matchAll(ADDRESS)) {
    const end = index + address.replace(/[.,;:!?'")\]”’]+$/, '').length
    for (let at = index; at < end; at += 1) kept.add(at)
  }
  let shown = curlyMarks(whole.map((character, at) => (kept.has(at) ? THING : character)).join(''))

  /** One character in place of what was typed, with the rest of its places marked as gone. */
  const put = (pattern, character, test = () => true) => {
    shown = shown.replace(pattern, (typed, ...found) => {
      const at = found.at(-2)
      if (starts.some((start) => start > at && start < at + typed.length) || !test(...found)) return typed
      return character + GONE.repeat(typed.length - 1)
    })
  }
  put(/(?<!\.)\.\.\.(?!\.)/g, '…')
  put(NAME_RANGE, '–')
  put(LETTER_RANGE, '–', (from, end) => !from || from < end)
  put(DATE_RANGE, '–')
  put(DATE_AND_TIME, '—', isTime)
  put(TIME_RANGE, '–', (from, end) => isTime(from) || isTime(end))
  put(FIGURE_RANGE, '–', isRange)
  put(UNIT_RANGE, '–', (from, unit, end) => amount(from) < amount(end))
  put(COUNTED_RANGE, '–', (word, from, end) => Number(from) < Number(end))
  put(OTHER_RANGE, '–')
  put(/(?<=\d)--(?=\d)/g, '–')
  const unsure = new Set([...shown.matchAll(UNSURE)].map(({ index }) => index))
  put(BREAK, '—', (...found) => !unsure.has(found.at(-2)))
  put(BY, '×')
  put(/(?<=^|[\s(["“‘])-(?=\$?\d)/g, '−')
  put(UNITS, '\u00A0')
  put(/(?<=[§¶]) (?=\d)/g, '\u00A0')
  shown = shown.replace(FORMULA, (typed) => typed.replace(/\d/g, (figure) => '₀₁₂₃₄₅₆₇₈₉'[figure]))

  return [...Array(text.length).keys()].map((at) => (kept.has(at) ? text[at] : shown[at])).join('')
}

/** Without the gaps, and with a thin space between a single and a double mark. */
const finish = (text) => text.replaceAll(GONE, '').replace(/(?<=’)(?=”)|(?<=“)(?=‘)/g, '\u202F')

/** A text on its own, such as a title or a description, with its real punctuation. */
export const punctuate = (text) => finish(inPlace(text))

const isCode = (node) =>
  /^(?:pre|code|kbd|samp|var|script|style)$/.test(node.tagName ?? node.data?.hName ?? node.name ?? '')

/** A comment shows nothing, and `{' '}` is a space. */
const isComment = (node) => /^\s*(?:\/\*[\s\S]*\*\/|<!--[\s\S]*-->)?\s*$/.test(node.value ?? THING)
const isSpace = (node) => node.type === 'break' || node.name === 'br' || /^(["'])\s+\1$/.test(node.value ?? '')

/** The pieces of text inside a node, in order, with a stand-in for what is no text. */
function collect(node, pieces) {
  // In Markdown, a tag of HTML and what it holds are beside each other, not one in the other.
  let code = ''
  for (const child of node.children) {
    const [, isEnd, tag = ''] = (child.type === 'html' && /^<(\/?)([a-z][\w-]*)/i.exec(child.value.toLowerCase())) || []
    if (code) {
      if (isEnd && tag === code) code = ''
    } else if (tag && isCode({ name: tag }) && !isEnd) {
      code = tag
      pieces.push({ value: THING })
    } else if (tag === 'br') pieces.push({ value: ' ' })
    else if (tag && !/^(?:img|svg|input|video|audio|iframe)$/.test(tag)) continue
    else if (child.type === 'text') pieces.push({ node: child, value: child.value })
    else if (isComment(child)) continue
    else if (isSpace(child)) pieces.push({ value: ' ' })
    else if (child.children && !isCode(child)) collect(child, pieces)
    else pieces.push({ value: THING })
  }
  return pieces
}

/** The places in a text of the keys that have a backslash before them in the file. */
function escaped(node, source) {
  const places = []
  const { start, end } = node.position ?? {}
  if (!source || start?.offset == null) return places
  let from = start.offset
  for (let at = 0; at < node.value.length && from < end.offset; ) {
    if (source[from] === '\\' && source[from + 1] === node.value[at]) {
      places.push(at)
      from += 2
      at += 1
    } else if (source[from] === node.value[at]) {
      from += 1
      at += 1
    } else if (source[from] === '&') {
      from = source.indexOf(';', from) + 1 || end.offset
      at += 1
    } else {
      from += 1
    }
  }
  return places
}

/** The address a heading gets from its words. */
const slug = (text) => text.toLowerCase().replace(/[^\p{L}\p{M}\p{Nd}\p{Pc}\- ]/gu, '').replaceAll(' ', '-')
const wordsOf = (node) =>
  /^(?:text|inlineCode)$/.test(node.type) ? node.value : (node.children ?? []).map(wordsOf).join('')

/** One paragraph, heading, or cell at a time, so that a mark can close what a bold word opened. */
function convert(node, page) {
  convertWords(node)
  if (isCode(node) || !node.children) return
  if (!node.children.some((child) => child.type === 'text' || child.type === 'mdxJsxTextElement' || /^(?:emphasis|strong|delete|link|linkReference)$/.test(child.type))) {
    for (const child of node.children) convert(child, page)
    return
  }
  const typed = node.type === 'heading' ? slug(wordsOf(node)) : ''
  const pieces = collect(node, [])
  const starts = []
  const keep = []
  let length = 0
  for (const piece of pieces) {
    starts.push(length)
    if (piece.node) keep.push(...escaped(piece.node, page.source).map((at) => length + at))
    length += piece.value.length
  }
  const shown = inPlace(pieces.map((piece) => piece.value).join(''), starts, keep)
  pieces.forEach((piece, at) => {
    if (piece.node) piece.node.value = finish(shown.slice(starts[at], starts[at] + piece.value.length))
  })
  for (const child of node.children) convertWithin(child)

  if (!typed || node.data?.hProperties?.id) return
  const { times = 0, isGiven = false } = page.slugs.get(typed) ?? {}
  // One that keeps its words is counted by whatever gives the others their address, unless an
  // earlier one with the same words was given its own here.
  const isChanged = isGiven || slug(wordsOf(node)) !== typed
  page.slugs.set(typed, { times: times + 1, isGiven: isChanged })
  if (isChanged) node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id: times ? `${typed}-${times}` : typed } }
}

const WORDS = /^(?:title|description|alt)$/

/** The alternative text and the title of a picture, a link, or a component in the page. */
function convertWords(node) {
  if (/^(?:image|link|definition|imageReference)$/.test(node.type)) {
    if (node.alt) node.alt = punctuate(node.alt)
    if (node.title) node.title = punctuate(node.title)
  }
  for (const attribute of node.attributes ?? []) {
    if (WORDS.test(attribute.name) && typeof attribute.value === 'string') attribute.value = punctuate(attribute.value)
  }
}

function convertWithin(node) {
  convertWords(node)
  if (!isCode(node)) node.children?.forEach(convertWithin)
}

/**
 * The words of a page’s own `metadata`, which a browser and a search engine show. A title can be an
 * object of titles.
 */
function convertMetadata(node, isWords = false) {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const each of node) convertMetadata(each)
    return
  }
  if (node.type === 'Property') {
    convertMetadata(node.value, isWords || WORDS.test(node.key.name ?? node.key.value))
  } else if (isWords && node.type === 'Literal' && typeof node.value === 'string') {
    node.value = punctuate(node.value)
    node.raw = JSON.stringify(node.value)
  } else if (isWords && node.type === 'TemplateLiteral') {
    for (const { value } of node.quasis) {
      value.cooked = punctuate(value.cooked)
      value.raw = punctuate(value.raw)
    }
  } else {
    for (const each of node.elements ?? node.properties ?? []) convertMetadata(each, isWords)
  }
}

export default function remarkPunctuation() {
  return (tree, file) => {
    const page = { source: file ? String(file) : '', slugs: new Map() }
    for (const node of tree.children) {
      if (node.type !== 'mdxjsEsm') {
        convert(node, page)
        continue
      }
      for (const statement of node.data?.estree?.body ?? []) {
        for (const variable of statement.declaration?.declarations ?? []) {
          if (variable.id.name === 'metadata') convertMetadata(variable.init)
        }
      }
    }
  }
}
