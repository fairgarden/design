import { CTABlock } from '@fairgarden/design/page/cta-block'

export function CTABlockBasic() {
  return (
    <CTABlock
      headline="Find a garden near you"
      action={{ label: 'Find a Garden', href: '#gardens' }}
    />
  )
}
