'use client'

import * as React from 'react'
import {
  AccountMenu,
  AccountMenuAction,
  AccountMenuLink,
  AccountMenuLinks,
  AccountMenuPreference,
  AccountMenuPreferences,
} from '@fairgarden/design/navigation/account-menu'
import { Select } from '@fairgarden/design/forms/select'

const languages = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'zh', label: '中文' },
]

/** Who is signed in: their links, the way out, and how this browser shows the site. */
export function AccountMenuSignedIn() {
  const [language, setLanguage] = React.useState('en')
  return (
    <AccountMenu label="Account" name="Maya Ortiz" detail="maya.ortiz@example.org">
      <AccountMenuLinks>
        <AccountMenuLink href="#services">Your services</AccountMenuLink>
        <AccountMenuLink href="#account">Your account</AccountMenuLink>
        <AccountMenuAction onClick={() => {}}>Sign out</AccountMenuAction>
      </AccountMenuLinks>
      <AccountMenuPreferences>
        <AccountMenuPreference label="Language">
          <Select
            variant="underline"
            items={languages}
            value={language}
            onValueChange={(next) => {
              if (next) setLanguage(next)
            }}
          />
        </AccountMenuPreference>
      </AccountMenuPreferences>
    </AccountMenu>
  )
}
