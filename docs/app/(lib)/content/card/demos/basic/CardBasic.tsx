import {
  Card,
  CardBody,
  CardMedia,
  CardTitle,
  CardTitleLink,
} from '@fairgarden/design/content/card'

export function CardBasic() {
  return (
    <Card faced>
      <CardMedia>
        <img src="/photos/marsh.svg" alt="" width={480} height={320} />
      </CardMedia>
      <CardTitle>
        <CardTitleLink href="#night-walk">Night walk</CardTitleLink>
      </CardTitle>
      <CardBody>Owls, moths and the smell of wet leaves.</CardBody>
    </Card>
  )
}
