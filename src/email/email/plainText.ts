/** One html-to-text selector's options: the part of its `SelectorDefinition` the preset sets. */
interface PlainTextSelector {
  selector: string
  options: { uppercase: boolean }
}

/**
 * The plain-text version's options, for React Email's `render`:
 * `render(email, { plainText: true, htmlToTextOptions: plainTextOptions })`.
 * html-to-text sets headings in capitals by default ("SPRING PLANTING IS
 * ON"); these keep the case the email was written in, as the design system
 * does, which sets caps only by style.
 */
export const plainTextOptions: { selectors: PlainTextSelector[] } = {
  selectors: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((selector) => ({ selector, options: { uppercase: false } })),
}
