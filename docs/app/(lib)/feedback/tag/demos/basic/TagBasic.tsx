import { Tag } from '@fairgarden/design/feedback/tag'

const leaf = (
  <svg viewBox="0 0 24 24">
    <path
      fillRule="evenodd"
      d="M3 21C3 9 9 3 21 3c0 12-6 18-18 18Zm2.5-2.5C14 18 18 14 18.5 5.5 10 6 6 10 5.5 18.5Z"
    />
  </svg>
)

export function TagBasic() {
  return (
    <Tag icon={leaf} href="#native-plants">
      Native plants
    </Tag>
  )
}
