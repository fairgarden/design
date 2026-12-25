/*
 * How a text says what it is to an Annotated Text around it (§12.30) [D280]:
 * attributes in its HTML, so a server writes them as well. Text Diff writes
 * its own.
 */

/** On what holds a text, by the name the app knows it by: `data-fgd-text`. */
export const TEXT = 'data-fgd-text'
/** On each of its paragraphs, their number from 0: `data-fgd-paragraph`. */
export const PARAGRAPH = 'data-fgd-paragraph'
/** On anything in a paragraph that is no part of its text, such as words only read out: `data-fgd-aside`. */
export const ASIDE = 'data-fgd-aside'

/** On a note beside the text, the id of the mark it is about: `data-fgd-note` (MarginNotes.tsx). */
export const NOTE = 'data-fgd-note'

/** Says that an element holds a text people can select words of. Its name is what a range gives back as its `source`. */
export const textSource = (name: string) => ({ [TEXT]: name })

/** Says which of its text's paragraphs an element is, from 0: `<p {...textParagraph(2)}>`. */
export const textParagraph = (index: number) => ({ [PARAGRAPH]: index })

/** Says that an element inside a paragraph is no part of its text: a note's number, a control. */
export const textAside = () => ({ [ASIDE]: '' })
