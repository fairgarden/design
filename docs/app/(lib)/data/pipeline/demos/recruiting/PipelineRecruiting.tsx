import { Pipeline, PipelineStage } from '@fairgarden/design/data/pipeline'
import styles from './recruiting.module.css'

const card = (name: string, note: string) => (
  <div className={styles.card}>
    <strong>{name}</strong>
    <span>{note}</span>
  </div>
)

/** Prospects on their way to membership. */
export function PipelineRecruiting() {
  return (
    <Pipeline switcherLabel="Stage">
      <PipelineStage id="interested" label="Interested" count={2}>
        {card('Lena Park', 'Met at the seed swap')}
        {card('Omar Haddad', 'Asked about plots')}
      </PipelineStage>
      <PipelineStage id="visited" label="Visited" count={1}>
        {card('Ruth Okafor', 'Toured on March 13')}
      </PipelineStage>
      <PipelineStage id="applied" label="Applied" count={1}>
        {card('Ines Costa', 'Application in review')}
      </PipelineStage>
      <PipelineStage id="joined" label="Joined" count={0} />
    </Pipeline>
  )
}
