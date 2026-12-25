import { Newsletter } from '@fairgarden/design/page/newsletter'

export function NewsletterBasic() {
  return (
    <Newsletter
      heading="Letters from the Orchard"
      emailLabel="Email Address"
      emailError="Enter an email address."
      submitLabel="Subscribe to Letters"
      printLabel="Subscribe at"
      printUrl="riverside.example/letters"
    />
  )
}
