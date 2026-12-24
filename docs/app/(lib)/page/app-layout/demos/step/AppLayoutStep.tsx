import { Button } from '@fairgarden/design/actions/button'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { Form } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { NavigationBar } from '@fairgarden/design/navigation/navigation-bar'
import { AppLayout } from '@fairgarden/design/page/app-layout'
import type from '@fairgarden/design/utils/type.module.css'
import styles from './step.module.css'

/**
 * A step on the way somewhere, here signing in: `width="step"`, one narrow
 * column in the middle, and neither a sidebar nor a menu, so there is
 * nothing to wander off to.
 */
export function AppLayoutStep() {
  return (
    <AppLayout
      width="step"
      preset="rose"
      mainId="step-main"
      skipLabel="Skip to main content"
      header={
        <NavigationBar
          wide
          skipLabel={null}
          logo={<span className={`${type.typeKicker} ${styles.wordmark}`}>Community Garden</span>}
          logoLabel="Community Garden home"
          logoHref="/garden"
        />
      }
    >
      <div className={styles.page}>
        <header className={styles.header}>
          <h1 className={type.typeH2}>Sign in</h1>
          <p className={type.typeLead}>We will send a code to your email.</p>
        </header>
        <Form className={styles.form}>
          <Field name="email">
            <FieldLabel>Email Address</FieldLabel>
            <Input type="email" autoComplete="email" />
          </Field>
          <div>
            <Button variant="solid" type="submit">
              Send the Code
            </Button>
          </div>
        </Form>
      </div>
    </AppLayout>
  )
}
