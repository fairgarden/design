import {
  Card,
  CardMedia,
  CardTitle,
  CardTitleLink,
} from '@fairgarden/design/content/card'
import { Carousel, CarouselSlide } from '@fairgarden/design/content/carousel'

const walks = [
  { title: 'Night walk', photo: '/photos/marsh.svg' },
  { title: 'Spring bird count', photo: '/photos/meadow.svg' },
  { title: 'Orchard pruning', photo: '/photos/orchard.svg' },
  { title: 'Seed swap', photo: '/photos/meadow.svg' },
]

export function CarouselBasic() {
  return (
    <Carousel
      kind="cards"
      label="Spring programs"
      trackLabel="Programs"
      controlLabels={['Previous program', 'Next program']}
    >
      {walks.map(({ title, photo }) => (
        <CarouselSlide key={title}>
          <Card>
            <CardMedia>
              <img src={photo} alt="" width={480} height={320} />
            </CardMedia>
            <CardTitle>
              <CardTitleLink href="#walks">{title}</CardTitleLink>
            </CardTitle>
          </Card>
        </CarouselSlide>
      ))}
    </Carousel>
  )
}
