import {
  Figure,
  FigureCaption,
  FigureMedia,
} from '@fairgarden/design/data/figure'

export function FigureBasic() {
  return (
    <Figure>
      <FigureMedia>
        <img
          src="/photos/marsh.svg"
          width={480}
          height={320}
          alt="A marsh at dusk"
        />
      </FigureMedia>
      <FigureCaption credit="Photo: Ada Reyes">
        The reeds mark how high the spring flood came.
      </FigureCaption>
    </Figure>
  )
}
