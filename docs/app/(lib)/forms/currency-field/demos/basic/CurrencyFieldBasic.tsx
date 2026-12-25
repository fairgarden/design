import { CurrencyField } from '@fairgarden/design/forms/currency-field'

export function CurrencyFieldBasic() {
  return <CurrencyField label="Gift Amount" currency="USD" defaultValue={50} />
}
