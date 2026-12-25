import { Marquee } from '@fairgarden/design/page/marquee'

export function MarqueeBasic() {
  return (
    <Marquee
      label="What we stand for"
      phrases={['Grown here', 'Picked this morning', 'Never frozen']}
    />
  )
}
