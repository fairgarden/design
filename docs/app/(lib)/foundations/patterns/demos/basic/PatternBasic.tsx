import { Ground } from '@fairgarden/design/foundations/ground'
import patterns from '@fairgarden/design/utils/pattern.module.css'
import type from '@fairgarden/design/utils/type.module.css'

export function PatternBasic() {
  return (
    <Ground kind="field" preset="clay" className={patterns.patternAwning}>
      <p className={type.typeH2}>Summer Market</p>
    </Ground>
  )
}
