'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Link } from '@fairgarden/design/actions/link'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form, FormActions, FormSummary } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { NavigationBar } from '@fairgarden/design/navigation/navigation-bar'
import { AppLayout } from '@fairgarden/design/page/app-layout'
import type from '@fairgarden/design/utils/type.module.css'
import styles from './sign-in.module.css'

/** Stands in for the server, which knows nobody yet. */
const signIn = () => new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), 900))

/**
 * One step, so neither a sidebar nor a menu. A password manager fills both
 * fields in, and what was typed stays when the server says no. The summary
 * takes focus, and never says which of the two was wrong: that would tell a
 * stranger who has an account.
 */
export function SignInPage() {
  const [refused, setRefused] = React.useState(false)
  const [busy, setBusy] = React.useState(false)

  const submit = async () => {
    setRefused(false)
    setBusy(true)
    setRefused(!(await signIn()))
    setBusy(false)
  }

  return (
    <AppLayout
      width="step"
      preset="rose"
      mainId="sign-in"
      skipLabel="Skip to main content"
      header={
        <NavigationBar
          wide
          skipLabel={null}
          logo={<span className={type.typeKicker}>Community Garden</span>}
          logoLabel="Community Garden home"
          logoHref="/"
        />
      }
    >
      <div className={styles.page}>
        <h1 className={type.typeH2}>Sign in</h1>
        <Form onFormSubmit={submit} busy={busy}>
          {refused ? (
            <FormSummary
              title="That email address and password don’t go together"
              errors={[
                { id: 'sign-in-email', message: 'Check your email address.' },
                { id: 'sign-in-password', message: 'Check your password.' },
              ]}
            />
          ) : null}
          <Field name="email">
            <FieldLabel>Email Address</FieldLabel>
            <Input id="sign-in-email" type="email" required autoComplete="username" />
            <FieldError>Enter your email address, such as name@example.org.</FieldError>
          </Field>
          <Field name="password">
            <FieldLabel>Password</FieldLabel>
            <Input
              id="sign-in-password"
              type="password"
              required
              autoComplete="current-password"
              reveal
              revealLabels={['Show', 'Hide']}
            />
            <FieldError>Enter your password.</FieldError>
          </Field>
          <FormActions>
            <Button type="submit" variant="solid" size="lg" aria-busy={busy || undefined}>
              {busy ? 'Signing In…' : 'Sign In'}
            </Button>
          </FormActions>
        </Form>
        <div className={`${type.typeBodyUi} ${styles.others}`}>
          <p>
            Forgot your password? <Link href="/new-password">Choose a new one</Link>
          </p>
          <p>
            New here? <Link href="/join">Join the garden</Link>
          </p>
        </div>
      </div>
    </AppLayout>
  )
}
