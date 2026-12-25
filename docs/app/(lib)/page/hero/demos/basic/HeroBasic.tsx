import { Hero } from '@fairgarden/design/page/hero'
import { Button } from '@fairgarden/design/actions/button'

export function HeroBasic() {
  return (
    <Hero
      title="Grown right here"
      lede="Vegetables from plots within a mile."
      actions={<Button variant="solid">Find a Garden</Button>}
    />
  )
}
