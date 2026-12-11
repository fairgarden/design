'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Link } from '@fairgarden/design/actions/link'
import {
  Card,
  CardBody,
  CardFooter,
  CardKicker,
  CardMedia,
  CardMeta,
  CardTitle,
  CardTitleLink,
} from '@fairgarden/design/content/card'
import { photo, title, type Content, type Kind } from './content'

/**
 * A case's web card, built on the client: the web Card tells its media
 * from its text by the element's type, which a server component hands it
 * as a lazy reference instead, so the entry card would stack.
 */
export function WebCard({ kind, content }: { kind: Kind; content: Content }) {
  return (
    <div data-testid="card">
      <Card {...kind} disabled={content.disabled} primary={content.primary} secondary={content.secondary}>
        {content.media ? (
          <CardMedia>
            {/* eslint-disable-next-line @next/next/no-img-element -- the email's twin is a plain img */}
            <img src={photo} alt="" width={552} height={368} />
          </CardMedia>
        ) : null}
        {content.kicker ? <CardKicker>{content.kicker}</CardKicker> : null}
        <CardTitle>
          <CardTitleLink href="https://example.org/planting">{content.title ?? title}</CardTitleLink>
        </CardTitle>
        {content.meta ? <CardMeta>{content.meta}</CardMeta> : null}
        {content.body ? <CardBody>{content.body}</CardBody> : null}
        {content.footer === 'link' ? (
          <CardFooter>
            <Link kind="standalone" href="https://example.org/planting">
              Read More
            </Link>
          </CardFooter>
        ) : content.footer === 'button' ? (
          <CardFooter>
            {/* A navigating Button, as every email button is: an action button doesn't print. */}
            <Button size="sm" render={<a href="https://example.org/planting" />} nativeButton={false}>
              Sign Up
            </Button>
          </CardFooter>
        ) : null}
      </Card>
    </div>
  )
}
