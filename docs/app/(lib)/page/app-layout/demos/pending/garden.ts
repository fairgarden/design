/** The garden's history: long enough to scroll. */
export const history: string[] = [
  'The lot stood empty for eleven years after the laundry burned down. Neighbors cut a hole in the fence in the spring of 1978, and carried out four truckloads of brick by hand.',
  'The first beds were railroad ties filled with soil from a subway excavation. Tomatoes did well in it. Carrots did not, and nobody planted them again until the soil was replaced.',
  'By 1984 there were thirty plots, a waitlist and an argument about chickens. The chickens stayed for two seasons, and their coop is the tool shed now.',
  'In 1991 the city put the lot up for sale. The gardeners bought it together, a square foot at a time, with bake sales, a benefit concert and one large check from somebody who never gave their name.',
  'The pear tree by the north gate was planted that fall. It bore nothing for nine years and has not stopped since, so the first Saturday of every September is for picking pears.',
  'The greenhouse came from a school that was closing. It took a weekend to take apart, a winter to put back together, and three meetings to agree on which way it should face.',
  'Rain barrels were added in 2006, and the pond the year after. The frogs arrived by themselves.',
  'Today there are forty-two plots, eleven shared beds, and a waitlist of about two years. The hole in the fence is a gate, and it is open every day from eight until dusk.',
]

/** The garden's rules: a document, with contents. */
export const rules: { id: string; title: string; level: 2; text: string }[] = [
  {
    id: 'pending-plots',
    title: 'Plots',
    level: 2,
    text: 'Each member has one plot. Keep its paths clear, and what grows on it inside its edges.',
  },
  {
    id: 'pending-water',
    title: 'Water',
    level: 2,
    text: 'Water before ten in the morning or after five in the evening. Hoses go back on their reels.',
  },
  {
    id: 'pending-work-days',
    title: 'Work days',
    level: 2,
    text: 'Each plot gives two mornings a season, and mending tools counts the same as digging.',
  },
]
