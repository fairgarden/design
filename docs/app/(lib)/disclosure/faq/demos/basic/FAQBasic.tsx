import {
  FAQ,
  FAQHeader,
  FAQItem,
  FAQList,
  FAQTitle,
} from '@fairgarden/design/disclosure/faq'

export function FAQBasic() {
  return (
    <FAQ>
      <FAQHeader>
        <FAQTitle>Visiting the preserves</FAQTitle>
      </FAQHeader>
      <FAQList defaultValue={['dogs']}>
        <FAQItem value="dogs" question="Can I bring my dog?">
          Yes, on a leash no longer than six feet.
        </FAQItem>
        <FAQItem value="fees" question="Is there an entry fee?">
          No. Every preserve is free.
        </FAQItem>
        <FAQItem value="hours" question="When are the gates open?">
          From dawn to dusk, every day of the year.
        </FAQItem>
        <FAQItem value="groups" question="Can I bring a school group?">
          Yes. Write to us two weeks ahead, and a guide will meet you.
        </FAQItem>
      </FAQList>
    </FAQ>
  )
}
