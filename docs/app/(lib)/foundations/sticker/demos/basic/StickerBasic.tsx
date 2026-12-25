import { Sticker, StickerDetail } from '@fairgarden/design/foundations/sticker'

export function StickerBasic() {
  return (
    <Sticker
      viewBox="0 0 152 152"
      halo={
        <path d="M28 132a8 8 0 0 1-8-8C20 60 60 20 124 20a8 8 0 0 1 8 8c0 64-40 104-104 104Z" />
      }
    >
      <path d="M28 124C28 64 64 28 124 28c0 60-36 96-96 96Z" />
      <StickerDetail>
        <path d="M44 108 96 56" />
      </StickerDetail>
    </Sticker>
  )
}
