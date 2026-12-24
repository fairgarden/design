/** The garden's rules, in order: the headings, and so the contents, with what each says. */
export const rules: { id: string; title: string; level: 2 | 3; text: string }[] = [
  {
    id: 'membership',
    title: 'Membership',
    level: 2,
    text: 'Anybody who lives in the neighborhood can join. A member has one vote, whatever the size of their plot, and keeps it for as long as their dues are paid.',
  },
  {
    id: 'joining',
    title: 'Joining',
    level: 3,
    text: 'Come to a work day, fill in the form at the gate, and pay the first season’s dues. The membership committee writes back within two weeks.',
  },
  {
    id: 'leaving',
    title: 'Leaving',
    level: 3,
    text: 'Say so in writing. What is growing on the plot is yours until the end of the season, and the next person on the waitlist takes it in the spring.',
  },
  {
    id: 'plots',
    title: 'Plots',
    level: 2,
    text: 'Each member has one plot. Keep its paths clear, and what grows on it inside its edges. A plot left untended for six weeks goes back to the garden, after two letters.',
  },
  {
    id: 'water',
    title: 'Water',
    level: 3,
    text: 'Water before ten in the morning or after five in the evening. Hoses go back on their reels, and the tap by the greenhouse is for seedlings only.',
  },
  {
    id: 'compost',
    title: 'Compost',
    level: 3,
    text: 'Greens and browns go in the first bay. Leave the other two alone: they are cooking. Finished compost is shared out on the first Saturday of April.',
  },
  {
    id: 'work-days',
    title: 'Work days',
    level: 2,
    text: 'Each plot gives two mornings a season. Whoever cannot dig can sort seeds, mend tools or bring lunch, and all of it counts the same.',
  },
  {
    id: 'meetings',
    title: 'Meetings',
    level: 2,
    text: 'The members meet four times a year. A meeting can decide with a fifth of the members there, by more yes votes than no votes.',
  },
  {
    id: 'changing-these-rules',
    title: 'Changing these rules',
    level: 2,
    text: 'Any member can propose a change. It is read at one meeting and voted on at the next, and it takes two thirds of the votes.',
  },
]
