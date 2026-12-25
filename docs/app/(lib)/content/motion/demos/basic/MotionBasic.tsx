import {
  Motion,
  MotionTally,
  MotionTallyRow,
} from '@fairgarden/design/content/motion'

export function MotionBasic() {
  return (
    <Motion
      title="That the garden add a second compost site."
      status="adopted"
      statusLabel="Adopted"
    >
      <MotionTally>
        <MotionTallyRow label="Yes" count={42} />
        <MotionTallyRow label="No" count={9} />
      </MotionTally>
    </Motion>
  )
}
