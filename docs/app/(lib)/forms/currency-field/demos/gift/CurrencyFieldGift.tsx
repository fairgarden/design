'use client'

import * as React from 'react'
import { AmountPicker, CurrencyField } from '@fairgarden/design/forms/currency-field'
import { ClientProvider } from '@fairgarden/design/utils/ClientProvider'
import styles from './gift.module.css'

/** A gift's amount, and dues typed in a German page's marks. */
export function CurrencyFieldGift() {
  const [amount, setAmount] = React.useState<number | null>(50)
  const [monthly, setMonthly] = React.useState(false)
  return (
    <div className={styles.stack}>
      <AmountPicker
        label="Gift amount"
        currency="USD"
        amounts={[25, 50, 100, 250]}
        value={amount}
        onValueChange={setAmount}
        otherLabel="Other amount"
        otherError="Enter an amount, such as 40."
        recurring={monthly}
        onRecurringChange={setMonthly}
        recurringLabel="Give monthly"
        recurringStateLabels={{ on: 'Monthly', off: 'Once' }}
      />
      <ClientProvider locale="de-DE">
        <div lang="de">
          <CurrencyField
            label="Jahresbeitrag"
            description="Mindestens 5 €"
            limitError="Geben Sie 5 € oder mehr ein."
            currency="EUR"
            min={5}
            defaultValue={1234.5}
          />
        </div>
      </ClientProvider>
    </div>
  )
}
