import { Skeleton, SkeletonGroup, SkeletonText } from '@fairgarden/design/feedback/skeleton'
import type from '@fairgarden/design/utils/type.module.css'
import { PresetGround } from '@/components/PresetGround'
import styles from './grounds.module.css'

const presets = ['paper', 'rose', 'heather', 'forest'] as const

/** Both of its colors are the ground's own, so it needs telling nothing. */
export function SkeletonGrounds() {
  return (
    <div className={styles.row}>
      {presets.map((preset) => (
        <PresetGround key={preset} preset={preset} className={styles.face}>
          <SkeletonGroup label={`Loading on ${preset}…`}>
            <Skeleton shape="round" width={48} height={48} />
            <p className={type.typeBodyUi}>
              <SkeletonText lines={3} />
            </p>
          </SkeletonGroup>
        </PresetGround>
      ))}
    </div>
  )
}
