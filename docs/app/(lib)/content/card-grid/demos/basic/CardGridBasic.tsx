import {
  Card,
  CardMedia,
  CardTitle,
  CardTitleLink,
} from '@fairgarden/design/content/card'
import {
  CardGrid,
  CardGridItem,
  CardGridList,
} from '@fairgarden/design/content/card-grid'

const walks = [
  { title: 'Night walk', photo: '/photos/marsh.svg' },
  { title: 'Spring bird count', photo: '/photos/meadow.svg' },
  { title: 'Orchard pruning', photo: '/photos/orchard.svg' },
]

export function CardGridBasic() {
  return (
    <CardGrid kind="editorial" header={{ heading: 'Get outside' }}>
      <CardGridList>
        {walks.map(({ title, photo }) => (
          <CardGridItem key={title}>
            <Card>
              <CardMedia>
                <img src={photo} alt="" width={480} height={320} />
              </CardMedia>
              <CardTitle>
                <CardTitleLink href="#walks">{title}</CardTitleLink>
              </CardTitle>
            </Card>
          </CardGridItem>
        ))}
      </CardGridList>
    </CardGrid>
  )
}
