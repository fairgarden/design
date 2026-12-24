import { TextDiff } from '@fairgarden/design/content/text-diff'
import { Mark } from '@fairgarden/design/content/mark'
import { fieldPresets, pageGroundPresets } from '@fairgarden/design/utils/presets'
import type from '@fairgarden/design/utils/type.module.css'
import { PresetGround } from '@/components/PresetGround'
import styles from './grounds.module.css'

const presets = [...pageGroundPresets, 'night', ...fieldPresets] as const

/** One yellow on every ground, with a change's two lines across it; and the one being read. */
export function MarkGrounds() {
  return (
    <div className={styles.grid}>
      {presets.map((preset) => (
        <PresetGround key={preset} preset={preset} className={styles.face}>
          <p className={type.typeBodyUi}>{preset}</p>
          <TextDiff
            before="Dues are $20."
            after="Dues are $25."
            deletedLabel="Deleted:"
            insertedLabel="Inserted:"
            marks={[{ id: preset, first: 0, last: 0, from: 5 }]}
            markLabel={null}
          />
          <p className={type.typeBody}>
            Due on <Mark current>May 1</Mark>.
          </p>
        </PresetGround>
      ))}
    </div>
  )
}
