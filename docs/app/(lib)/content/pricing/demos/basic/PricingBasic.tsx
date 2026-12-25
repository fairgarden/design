import {
  Pricing,
  PricingAmount,
  PricingCurrency,
  PricingPeriod,
  PricingPrice,
} from '@fairgarden/design/content/pricing'

export function PricingBasic() {
  return (
    <Pricing kind="inline">
      <PricingPrice value="12">
        <PricingCurrency>$</PricingCurrency>
        <PricingAmount>12</PricingAmount>
        <PricingPeriod>per person</PricingPeriod>
      </PricingPrice>
    </Pricing>
  )
}
