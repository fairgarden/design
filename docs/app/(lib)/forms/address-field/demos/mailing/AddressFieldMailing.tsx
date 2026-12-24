'use client'

import * as React from 'react'
import { AddressField, type Address } from '@fairgarden/design/forms/address-field'

const missing = { line1: 'Enter a street address.', city: 'Enter a city.', postal: 'Enter a postal code.' }

/** A member's mailing address, its fields in the chosen country's order. */
export function AddressFieldMailing() {
  const [address, setAddress] = React.useState<Address>({ country: 'US', line1: '12 River Road', city: 'Hudson', region: 'NY', postal: '12534' })
  return (
    <AddressField
      legend="Mailing Address"
      countries={['US', 'CA', 'GB', 'DE', 'FR', 'JP', 'MX']}
      value={address}
      onValueChange={setAddress}
      labels={{
        country: 'Country',
        line1: 'Street Address',
        line2: 'Apartment or Suite (optional)',
        city: 'City',
        region: (country) => (country === 'US' ? 'State' : country === 'CA' ? 'Province' : 'Region'),
        postal: (country) => (country === 'US' ? 'ZIP Code' : 'Postal Code'),
      }}
      required
      emptyError={(part) => missing[part as keyof typeof missing]}
      name="address"
    />
  )
}
