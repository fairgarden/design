'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { SpecList, SpecListItem } from '@fairgarden/design/data/spec-list'
import { AmountPicker } from '@fairgarden/design/forms/currency-field'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form, FormActions, FormSummary } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { NavDrawer, NavDrawerLink } from '@fairgarden/design/navigation/nav-drawer'
import { NavigationBar } from '@fairgarden/design/navigation/navigation-bar'
import { NavigationMenu, NavigationMenuItem, NavigationMenuLink } from '@fairgarden/design/navigation/navigation-menu'
import { Footer } from '@fairgarden/design/page/footer'
import type from '@fairgarden/design/utils/type.module.css'
import styles from './donation.module.css'

const pages = [
  { title: 'Programs', href: '/programs' },
  { title: 'News', href: '/news' },
  { title: 'Give', href: '/give' },
]

/** “$50”, and “$12.50”. */
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', trailingZeroDisplay: 'stripIfInteger' })

type Errors = Partial<Record<'amount' | 'name' | 'email', string>>

/**
 * A gift, on a site. No amount is picked beforehand and it starts at “Once”,
 * so nobody gives more than they meant to. The button says what it does, with
 * the amount in it.
 */
export function DonationPage() {
  const [amount, setAmount] = React.useState<number | null>(null)
  const [monthly, setMonthly] = React.useState(false)
  const [errors, setErrors] = React.useState<Errors>({})
  const [busy, setBusy] = React.useState(false)

  const give = (values: Record<string, unknown>) => {
    const wrong: Errors = {}
    if (!amount) wrong.amount = 'Choose an amount, or enter another one.'
    if (!values.name) wrong.name = 'Enter your name.'
    if (!values.email) wrong.email = 'Enter an email address, such as name@example.org.'
    setErrors(wrong)
    if (Object.keys(wrong).length > 0) return
    // Stands in for the payment page, which opens next.
    setBusy(true)
    window.setTimeout(() => setBusy(false), 1500)
  }

  const failed = Object.entries(errors)

  return (
    <div className={styles.page}>
      <NavigationBar
        logo={<span className={type.typeKicker}>Community Garden</span>}
        logoLabel="Community Garden home"
        logoHref="/"
        skipLabel="Skip to main content"
        skipHref="#give"
        drawer={
          <NavDrawer label="Menu" closeLabel="Close" navLabel="Main">
            {pages.map(({ title, href }) => (
              <NavDrawerLink key={href} href={href}>
                {title}
              </NavDrawerLink>
            ))}
          </NavDrawer>
        }
      >
        <NavigationMenu label="Main" currentPath="/give">
          {pages.map(({ title, href }) => (
            <NavigationMenuItem key={href}>
              <NavigationMenuLink href={href}>{title}</NavigationMenuLink>
            </NavigationMenuItem>
          ))}
        </NavigationMenu>
      </NavigationBar>

      <main id="give" tabIndex={-1} className={styles.main}>
        <header className={styles.header}>
          <h1 className={type.typeH2}>Give to the garden</h1>
          <p className={type.typeLead}>Gifts pay for water, soil and tools. You enter your card on the next page.</p>
        </header>

        <Form className={styles.form} errors={errors} onFormSubmit={give} busy={busy}>
          {failed.length > 0 ? (
            <FormSummary
              title={failed.length === 1 ? 'One answer to go' : `${failed.length} answers to go`}
              errors={failed.map(([name, message]) => ({ id: `give-${name}`, message }))}
            />
          ) : null}
          <AmountPicker
            id="give-amount"
            label="Gift Amount"
            currency="USD"
            amounts={[25, 50, 100, 250]}
            value={amount}
            onValueChange={(next) => {
              setAmount(next)
              setErrors(({ amount: _, ...others }) => others)
            }}
            error={errors.amount}
            otherLabel="Other Amount"
            otherError="Enter an amount, such as 40."
            recurring={monthly}
            onRecurringChange={setMonthly}
            recurringLabel="Give Monthly"
            recurringStateLabels={{ on: 'Monthly', off: 'Once' }}
          />
          <Field name="name">
            <FieldLabel>Your Name</FieldLabel>
            <Input id="give-name" autoComplete="name" />
            <FieldError />
          </Field>
          <Field name="email">
            <FieldLabel>Email Address</FieldLabel>
            <Input id="give-email" type="email" autoComplete="email" />
            <FieldDescription>For your receipt.</FieldDescription>
            <FieldError />
          </Field>
          <FormActions>
            <Button type="submit" variant="solid" size="lg" aria-busy={busy || undefined}>
              {busy ? 'Opening Payment…' : amount ? `Give ${dollars.format(amount)}${monthly ? ' a Month' : ''}` : 'Give'}
            </Button>
          </FormActions>
        </Form>

        <section className={styles.spent} aria-labelledby="give-spent">
          <h2 id="give-spent" className={type.typeSubhead}>
            What gifts paid for in 2026
          </h2>
          <SpecList>
            <SpecListItem label="Water">$1,240</SpecListItem>
            <SpecListItem label="Soil and compost">$860</SpecListItem>
            <SpecListItem label="Tools for the shed">$410</SpecListItem>
          </SpecList>
        </section>
      </main>

      <Footer
        brand="Community Garden"
        sitemapLabel="Site"
        sitemap={pages.map(({ title, href }) => ({ label: title, href, links: [] }))}
        legalLabel="Legal"
        legal={[{ label: 'Privacy', href: '/privacy' }]}
        copyright="© 2027 Community Garden"
      />
    </div>
  )
}
