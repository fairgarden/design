import { diffText, rowText, type TextDiffRow } from '@fairgarden/design/content/text-diff'

/** One article of the bylaws, as it is in force and as the amendment would have it. */
export interface Article {
  /** What its text is called by a comment, and its `id` on the page. */
  id: string
  title: string
  rows: TextDiffRow[]
}

const article = (id: string, title: string, before: string[], after: string[]): Article => ({
  id,
  title,
  rows: diffText(before.join('\n\n'), after.join('\n\n')),
})

const quorum = 'Section 2. Quorum. A majority of the directors in office constitutes a quorum.'
const plots = 'Section 1. Assignment. Plots are assigned each spring, in the order requests arrive.'
const conduct = 'Section 3. Conduct. Members treat one another and the land with care, and settle a dispute with the Chair before it goes to the board.'

/** The amendment before the members, compared once. */
export const articles: Article[] = [
  article(
    'article-4',
    'Article IV. Board meetings',
    [
      'Section 1. Regular meetings. The board meets monthly, at a time and place set by the Chair.',
      quorum,
      'Section 3. Notice. Notice of each meeting is mailed to every director at least ten days before it.',
    ],
    [
      'Section 1. Regular meetings. The board meets at least quarterly, at a time and place set by the Chair.',
      quorum,
      'Section 3. Notice. Notice of each meeting is sent by mail or email to every director at least seven days before it.',
      'Section 4. Remote participation. A director may attend any meeting by video or telephone, and counts toward the quorum.',
    ]
  ),
  article(
    'article-5',
    'Article V. Dues',
    [
      'Section 1. Amount. Members pay dues of $20 a season.',
      'Section 2. When due. Dues are due on May 1. A member who has not paid by June 1 gives up the plot.',
    ],
    [
      'Section 1. Amount. Members pay dues of $25 a season. A member who gives twelve hours of work pays half.',
      'Section 2. When due. Dues are due on May 1. The Treasurer can agree with a member on more time. A member who has not paid by July 1, and has agreed on nothing, gives up the plot.',
    ]
  ),
  article(
    'article-6',
    'Article VI. The garden',
    [plots, 'Section 2. Water. Members water by hand in the early morning.', conduct],
    [plots, 'Section 2. Water. Members water by hand or by drip line, in the early morning or the evening.', conduct]
  ),
]

export const articleBy = (id: string) => articles.find((one) => one.id === id)

/** What a paragraph is called: "Section 4". */
export const sectionOf = (row: TextDiffRow) => (rowText(row, 'after') || rowText(row)).split('.', 1)[0]
