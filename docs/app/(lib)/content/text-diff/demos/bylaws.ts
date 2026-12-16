/** Article IV of a community garden's bylaws, in force and as the proposed amendment would leave it. */
export const inForce = `Section 1. Regular meetings. The Board of Directors shall meet monthly at a time and place set by the Chair.

Section 2. Quorum. A majority of the directors in office constitutes a quorum.

Section 3. Notice. Notice of each meeting shall be mailed to every director at least ten days before the meeting.`

export const asAmended = `Section 1. Regular meetings. The Board of Directors shall meet at least quarterly, at a time and place set by the Chair.

Section 2. Quorum. A majority of the directors in office constitutes a quorum.

Section 3. Notice. Notice of each meeting shall be sent by mail or email to every director at least seven days before the meeting.

Section 4. Remote participation. A director may attend any meeting by video or telephone, and counts toward the quorum.`

const sections = [
  'Section 1. Name. The organization is the Riverside Community Garden.',
  'Section 2. Purpose. The garden grows food and flowers on shared land for its members and neighbors.',
  'Section 3. Members. Any person who keeps a plot or volunteers twelve hours a season may be a member.',
  'Section 4. Dues. Members pay dues each season, as the Board sets them.',
  'Section 5. Plots. Plots are assigned each spring, in the order requests arrive.',
  'Section 6. Water. Members water by hand in the early morning.',
  'Section 7. Tools. Shared tools are returned to the shed the same day.',
  'Section 8. Compost. Only plant matter goes in the compost bins.',
  'Section 9. Conduct. Members treat one another and the land with care.',
]

/** The whole article, before and after an amendment to its sixth section. */
export const article = {
  before: sections.join('\n\n'),
  after: sections
    .map((section) =>
      section.startsWith('Section 6.')
        ? 'Section 6. Water. Members water by hand or by drip line, in the early morning or the evening.'
        : section
    )
    .join('\n\n'),
}
