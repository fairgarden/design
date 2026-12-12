import { Button } from '@fairgarden/design/actions/button'
import { Skeleton, SkeletonGroup, SkeletonText } from '@fairgarden/design/feedback/skeleton'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { Input } from '@fairgarden/design/forms/input'
import type from '@fairgarden/design/utils/type.module.css'
import styles from './shapes.module.css'

/** A picture, a title and two paragraphs loading; then a form, whose labels need no loading and whose values do. */
export function SkeletonShapes() {
  return (
    <SkeletonGroup label="Loading your details…">
      <div className={styles.columns}>
        <div className={styles.stack}>
          <Skeleton shape="box" width="100%" height="160px" />
          <h3 className={type.typeH2}>
            <Skeleton width="10ch" />
          </h3>
          <p className={type.typeBodyUi}>
            <SkeletonText lines={3} />
          </p>
          <p className={type.typeBodyUi} data-words>
            <SkeletonText>The trail is open from dawn to dusk, and the bridge is being mended until June.</SkeletonText>
          </p>
        </div>
        <div className={styles.stack}>
          <Field name="name">
            <FieldLabel>Name</FieldLabel>
            <Skeleton>
              <Input />
            </Skeleton>
          </Field>
          <Field name="notes">
            <FieldLabel>Notes</FieldLabel>
            <Skeleton>
              <Input multiline rows={3} />
            </Skeleton>
          </Field>
          <Field name="code">
            <FieldLabel>Postal Code</FieldLabel>
            <Skeleton width="fit-content">
              <Input style={{ width: '12ch' }} />
            </Skeleton>
          </Field>
          <div className={styles.row}>
            <Skeleton shape="round">
              <Button variant="solid">Save Details</Button>
            </Skeleton>
            <Skeleton shape="round">
              <Button>Cancel</Button>
            </Skeleton>
          </div>
        </div>
      </div>
    </SkeletonGroup>
  )
}
