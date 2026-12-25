import {
  Timeline,
  TimelineEntry,
  TimelineList,
  TimelineText,
  TimelineTitle,
} from '@fairgarden/design/content/timeline'

export function TimelineBasic() {
  return (
    <Timeline>
      <TimelineList>
        <TimelineEntry date="1987">
          <TimelineTitle>First beds planted</TimelineTitle>
          <TimelineText>Twelve families took a plot.</TimelineText>
        </TimelineEntry>
        <TimelineEntry date="2004">
          <TimelineTitle>Orchard opened</TimelineTitle>
          <TimelineText>Neighbors planted 30 fruit trees.</TimelineText>
        </TimelineEntry>
      </TimelineList>
    </Timeline>
  )
}
