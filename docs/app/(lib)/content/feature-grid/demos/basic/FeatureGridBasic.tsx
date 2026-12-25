import {
  FeatureGrid,
  FeatureGridBody,
  FeatureGridCell,
  FeatureGridHeading,
  FeatureGridIcon,
  FeatureGridList,
} from '@fairgarden/design/content/feature-grid'
import { Icon } from '@fairgarden/design/foundations/icon'

const ways = [
  { icon: 'search', title: 'Find a trail', body: 'By distance and terrain.' },
  { icon: 'download', title: 'Take the map', body: 'It works offline.' },
  { icon: 'send', title: 'Write to a steward', body: 'We answer in two days.' },
] as const

export function FeatureGridBasic() {
  return (
    <FeatureGrid>
      <FeatureGridList>
        {ways.map(({ icon, title, body }) => (
          <FeatureGridCell key={title}>
            <FeatureGridIcon>
              <Icon name={icon} size="block" />
            </FeatureGridIcon>
            <FeatureGridHeading>{title}</FeatureGridHeading>
            <FeatureGridBody>{body}</FeatureGridBody>
          </FeatureGridCell>
        ))}
      </FeatureGridList>
    </FeatureGrid>
  )
}
