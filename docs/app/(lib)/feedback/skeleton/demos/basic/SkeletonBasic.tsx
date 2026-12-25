import {
  Skeleton,
  SkeletonGroup,
  SkeletonText,
} from '@fairgarden/design/feedback/skeleton'

export function SkeletonBasic() {
  return (
    <SkeletonGroup label="Loading trails…">
      <Skeleton shape="round" width={48} height={48} />
      <p>
        <SkeletonText lines={3} />
      </p>
    </SkeletonGroup>
  )
}
