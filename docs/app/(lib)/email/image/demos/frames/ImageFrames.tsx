import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Image } from '@fairgarden/design/email/image'
import { Inline } from '@fairgarden/design/email/inline'
import { Section } from '@fairgarden/design/email/section'
import { Text } from '@fairgarden/design/email/text'

const photo = 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1104&h=736&fit=crop'
const mark = 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=96&h=96&fit=crop'

export function ImageFrames() {
  return (
    <Email preview="Images" lang="en">
      <Section gap={5}>
        <Image src={photo} alt="Morning light through alder woods along the river" width={552} height={368} fill radius="frame" />
        <Inline gap="2-5">
          <Image src={mark} alt="" width={40} height={40} radius="round" plate />
          <Text type="kicker">Riverbend Land Trust</Text>
        </Inline>
      </Section>
      <Ground preset="night">
        <Section density="compact">
          <Inline gap="2-5">
            <Image src={mark} alt="" width={40} height={40} radius="round" plate />
            <Text type="kicker">On the night band, the plate turns light</Text>
          </Inline>
        </Section>
      </Ground>
    </Email>
  )
}
