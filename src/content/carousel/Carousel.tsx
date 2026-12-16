'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { Button } from '../../actions/button'
import { Figure, FigureCaption, FigureMedia } from '../../data/figure'
import { ScrollArea } from '../../data/scroll-area'
import { useLocale } from '../../utils/ClientProvider'
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect'
import { formatInteger } from '../../utils/numerals'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScope, useScopeAttributes } from '../../utils/scope'
import { say, type Words } from '../../utils/words'
import styles from './carousel.module.css'

/*
 * Carousel (§12.4): secondary items in short horizontal space (similar
 * species, related products, photo sets), at least four. No Base UI
 * primitive exists, so it is composed: a named `section`, a Scroll Area in
 * its `rail` kind (§10.19: the native scroller, whose horizontal scrollbar
 * is the position rail [D207]), a `ul` of slides, whose count and positions
 * the screen reader says in its own words, Previous and Next Buttons and a
 * polite count. It never autoplays or loops, has no dots, and a
 * vertical wheel never moves the track [D186].
 *
 * Implementation (CSS Modules + CVA)
 * - Module: carousel.module.css; CVA function `carousel`.
 * - Axes: `kind` → cards | photos → `cards`, `photos` (required); `post` →
 *   `post` (cards only: editorial post cards, 3 + peek from 1024 px;
 *   without it image and portrait cards, 2 + peek) [D186]; `atStart`,
 *   `atEnd` → `atStart`, `atEnd` and `static` → `static` are state classes
 *   the component computes from the Scroll Area (unmanaged element), never
 *   props; `summarized` (computed) marks a photo set of more than 6 for its
 *   print summary; `primary`, `secondary` → scales module classes.
 * - Compound variants: none.
 * - Defaults: post false, atStart false, atEnd false, static false (`kind`
 *   is required); color axes: none [D133].
 * - Color fallback: inherits the scope and passes both props to the slides.
 *   Secondary drives none of the carousel's own parts.
 * - States: `prev` and `next` are §9.9 step-pager Buttons (the outline
 *   icon-only Button): `:hover` → the --primary3 fill with the edge
 *   unchanged, the glyph at the next tier's weight [D181]; `:focus-visible`
 *   → the ring; `:active` → the inverse pair [D84]. The Scroll Area's
 *   overflow edges live in its module. `atStart`
 *   / `atEnd` → that button is omitted with its space kept; `static` →
 *   controls hidden (the rail hides itself without overflow).
 * - Parts: base, header, viewport (the Scroll Area root, with its
 *   Viewport), track (its Content, at the viewport's width through
 *   `fitContent={false}`), list, slide, controls, count, pager,
 *   prev, next (prevGlyph / nextGlyph are the Buttons' icons), and
 *   printSummary; the rail is the viewport's native scrollbar.
 * - Scope: none.
 * - Container: `base` is the inline-size container `carousel`; the slide
 *   widths and, from 1024 px, the photo strip's fixed track height query
 *   it [D186]. Baseline without support: slide widths as percentages of the
 *   track, so the peek holds at any width; the stack step below 360 px has
 *   the --xs-n-below viewport fallback. `static` comes from measured
 *   overflow, not a query (§5.10.2) [D163].
 */
export const carousel = cva(styles.base, {
  variants: {
    kind: {
      cards: styles.cards,
      photos: styles.photos,
    },
    post: {
      true: styles.post,
    },
    atStart: {
      true: styles.atStart,
    },
    atEnd: {
      true: styles.atEnd,
    },
    static: {
      true: styles.static,
    },
    summarized: {
      true: styles.summarized,
    },
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
  defaultVariants: {
    post: false,
    atStart: false,
    atEnd: false,
    static: false,
  },
})

type CarouselVariants = VariantProps<typeof carousel>

interface CarouselCommonProps extends Omit<React.ComponentPropsWithRef<'section'>, 'children'> {
  /** The carousel's accessible name, e.g. "Similar species". */
  label: string
  /** The module header (§11.8), above the track. */
  header?: React.ReactNode
  /** The slides: `CarouselSlide`s (cards) or `CarouselPhoto`s (photos), at least four. */
  children: React.ReactNode
  /** The accessible name of the scrolling track inside it, a focus stop of its own: "Slides". */
  trackLabel: string
  /** The buttons' accessible names: "Previous" and "Next". */
  controlLabels: readonly [previous: React.ReactNode, next: React.ReactNode]
  /** The count beside the buttons: "3 of 12", from a function given both. Default: the figures alone, "3/12". */
  countText?: Words<[current: number, total: number]>
  /**
   * What a photo set of more than 6 slides prints after its first one: "5
   * more images", from a function given how many. Default: the figure alone,
   * "+5".
   */
  printMoreText?: Words<[count: number]>
  /** The short URL printed after `printMoreText`, in parentheses: "example.org/gallery". No protocol. */
  printUrl?: string
  /**
   * Primary Radix scale: buttons, count, rail and thumb, and the slides'
   * inherited primary. Never defaulted; omitted, it inherits the scope [D133].
   */
  primary?: CarouselVariants['primary']
  /** Secondary Radix scale, passed to the slides; no carousel part uses it. Never defaulted. */
  secondary?: CarouselVariants['secondary']
}

interface CarouselCardsProps extends CarouselCommonProps {
  /**
   * `cards`: §12.2 cards, 2 portrait + peek (1 + peek below 360 px of
   * container). `photos`: captioned figures at ≈ 88%, each photo at most
   * 480 px tall, and from 1024 px a fixed 480 px strip whose slides keep
   * their photos' own ratios.
   */
  kind: 'cards'
  /**
   * Editorial post cards: 1 landscape slide at ≈ 85% at base, 2 + peek from
   * 768 px, 3 + peek from 1024 px of container [D186]. Default `false`.
   */
  post?: boolean
}

interface CarouselPhotosProps extends CarouselCommonProps {
  kind: 'photos'
  post?: never
}

/** Props for Carousel: `section` props, the kind (and `post` for cards), label, header, slides and the color axes. */
export type CarouselProps = CarouselCardsProps | CarouselPhotosProps

interface CarouselState {
  atStart: boolean
  atEnd: boolean
  isStatic: boolean
  current: number
}

const THIN = '\u2009'

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function slidesOf(list: HTMLElement | null): HTMLElement[] {
  return list ? (Array.from(list.children) as HTMLElement[]) : []
}

/**
 * The snapport's start edge in client coordinates: the viewport's start
 * edge plus its inline-start scroll padding, where snap aligns each
 * slide's start [D207].
 */
function snapportStart(viewport: HTMLElement): { rtl: boolean; edge: number } {
  const style = getComputedStyle(viewport)
  const rtl = style.direction === 'rtl'
  const padding = parseFloat(style.scrollPaddingInlineStart) || 0
  const box = viewport.getBoundingClientRect()
  return { rtl, edge: rtl ? box.right - viewport.clientLeft - padding : box.left + viewport.clientLeft + padding }
}

/** How far a slide's start sits past the snapport's start (negative: before it). */
function leadOf(slide: HTMLElement, port: { rtl: boolean; edge: number }): number {
  const rect = slide.getBoundingClientRect()
  return port.rtl ? port.edge - rect.right : rect.left - port.edge
}

/** A snap event's inline target, where the browser reports one (`scrollsnapchange`). */
type SnapChangeEvent = Event & { snapTargetInline?: Element | null }

/**
 * The carousel. The browser's own scroll snap places every slide: a swipe
 * or trackpad scroll comes to rest on a slide's start, and the Previous and
 * Next buttons and the arrow, Home and End keys on the focused track move
 * it one slide at a time to exactly the position snap would choose. In
 * print, card slides become a 2-up grid and photo sets of up to 6 a 3-up
 * grid; a larger photo set prints its first slide, how many more there are
 * and the short URL. The slides are a list, so assistive technology says
 * each one's place in it; `aria-roledescription` on the Carousel and its
 * slides names them otherwise.
 */
export function Carousel(props: CarouselProps) {
  const {
    kind,
    post,
    label,
    header,
    trackLabel,
    controlLabels,
    countText,
    printMoreText,
    printUrl,
    primary,
    secondary,
    className,
    style,
    children,
    ...rest
  } = props

  const scope = useScope()
  const scopeAttributes = useScopeAttributes()
  const { locale } = useLocale()
  const prevRef = React.useRef<HTMLButtonElement | null>(null)
  const nextRef = React.useRef<HTMLButtonElement | null>(null)

  const slides = React.Children.toArray(children).filter(React.isValidElement)
  const total = slides.length
  const summarized = kind === 'photos' && total > 6

  const rootRef = React.useRef<HTMLElement | null>(null)
  const viewportRef = React.useRef<HTMLDivElement | null>(null)
  const listRef = React.useRef<HTMLUListElement | null>(null)
  const [state, setState] = React.useState<CarouselState>({
    atStart: true,
    atEnd: false,
    isStatic: false,
    current: 1,
  })
  // A pager button hides at its end of the track: if it has the focus then, the focus moves to the other one, not to the
  // page's top. Before the browser restyles: once the hidden button has dropped the focus, it's too late to tell.
  useIsoLayoutEffect(() => {
    if (state.atEnd && document.activeElement === nextRef.current) prevRef.current?.focus()
    if (state.atStart && document.activeElement === prevRef.current) nextRef.current?.focus()
  }, [state.atStart, state.atEnd])
  const [bleed, setBleed] = React.useState(0)
  // The slide snap last settled on, from `scrollsnapchange` where the browser
  // reports it; null means measure the snapport instead.
  const snappedRef = React.useRef<number | null>(null)

  const read = React.useCallback(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const offset = Math.abs(viewport.scrollLeft)
    const max = viewport.scrollWidth - viewport.clientWidth
    const isStatic = max <= 1
    const atStart = offset <= 1
    const atEnd = isStatic || offset >= max - 1
    const first = snappedRef.current ?? firstInView(viewport, listRef.current)
    const current = atEnd && !isStatic ? total : first + 1
    setState((previous) =>
      previous.atStart === atStart &&
      previous.atEnd === atEnd &&
      previous.isStatic === isStatic &&
      previous.current === current
        ? previous
        : { atStart, atEnd, isStatic, current },
    )
  }, [total])

  // The end bleeds to the viewport edge on a band, to the field's inner
  // edge inside a field, and not at all inside a face [D186].
  const measureBleed = React.useCallback(() => {
    const root = rootRef.current
    if (!root) return
    const rect = root.getBoundingClientRect()
    const rtl = getComputedStyle(root).direction === 'rtl'
    let edge: number | null = null
    if (scope.kind === 'band') {
      edge = rtl ? 0 : document.documentElement.clientWidth
    } else if (scope.kind === 'field') {
      const field = root.parentElement?.closest<HTMLElement>('[data-theme]')
      if (field) {
        const box = field.getBoundingClientRect()
        const start = box.left + field.clientLeft
        edge = rtl ? start : start + field.clientWidth
      }
    }
    // Kept to the hundredth, not the whole pixel: the bleed is the snapport's
    // end padding and the trailing space, so a rounded value would leave the
    // last slide a fraction off the container's edge at the end (RTL: 0.7–1 px).
    const next =
      edge == null
        ? 0
        : Math.max(0, Math.round((rtl ? rect.left - edge : edge - rect.right) * 100) / 100)
    setBleed((previous) => (previous === next ? previous : next))
  }, [scope.kind])

  React.useEffect(() => {
    const viewport = viewportRef.current
    const root = rootRef.current
    if (!viewport || !root) return undefined

    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        measureBleed()
        read()
      })
    }
    // Snap reports the slide it settled on where the browser supports it;
    // elsewhere `read` measures the snapport with the same maths.
    const onSnapChange = (event: SnapChangeEvent) => {
      const index = slidesOf(listRef.current).indexOf(event.snapTargetInline as HTMLElement)
      snappedRef.current = index >= 0 ? index : null
      schedule()
    }
    const snapEvents = 'onscrollsnapchange' in viewport
    if (snapEvents) viewport.addEventListener('scrollsnapchange', onSnapChange)
    schedule()
    viewport.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    const observer = new ResizeObserver(schedule)
    observer.observe(root)
    observer.observe(viewport)
    if (listRef.current) observer.observe(listRef.current)
    return () => {
      cancelAnimationFrame(frame)
      if (snapEvents) viewport.removeEventListener('scrollsnapchange', onSnapChange)
      viewport.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      observer.disconnect()
    }
  }, [read, measureBleed])

  // Scrolls straight to the target's snap position (its start on the
  // snapport's start, clamped at the end by the browser), so mandatory snap
  // has nothing left to correct: one movement, smooth or, under reduced
  // motion, instant [D207].
  const scrollToIndex = React.useCallback((index: number) => {
    const viewport = viewportRef.current
    const items = slidesOf(listRef.current)
    const target = items[Math.max(0, Math.min(items.length - 1, index))]
    if (!viewport || !target) return
    const port = snapportStart(viewport)
    const lead = leadOf(target, port)
    viewport.scrollBy({
      left: port.rtl ? -lead : lead,
      behavior: prefersReducedMotion() ? 'instant' : 'smooth',
    })
  }, [])

  const step = React.useCallback(
    (direction: 1 | -1) => {
      // From the end, Previous returns to the slide before the first one in view.
      const from =
        state.atEnd && !state.isStatic
          ? firstInView(viewportRef.current, listRef.current)
          : state.current - 1
      scrollToIndex(from + direction)
    },
    [scrollToIndex, state.atEnd, state.isStatic, state.current],
  )

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== viewportRef.current) return
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight'
    const back = rtl ? 'ArrowRight' : 'ArrowLeft'
    if (event.key === forward) step(1)
    else if (event.key === back) step(-1)
    else if (event.key === 'Home') scrollToIndex(0)
    else if (event.key === 'End') scrollToIndex(total - 1)
    else return
    event.preventDefault()
  }

  const bleedStyle = { ...style, '--carousel-bleed': `${bleed}px` } as React.CSSProperties

  return (
    <section
      {...rest}
      {...scopeAttributes}
      ref={rootRef}
      style={bleedStyle}
      aria-label={label}
      className={carousel({
        kind,
        post: kind === 'cards' && post === true,
        atStart: state.atStart,
        atEnd: state.atEnd,
        static: state.isStatic,
        summarized,
        primary,
        secondary,
        className,
      })}
    >
      {header != null ? <div className={styles.header}>{header}</div> : null}
      <ScrollArea
        kind="rail"
        label={trackLabel}
        viewportRef={viewportRef}
        className={styles.viewport}
        // The track (the Scroll Area's content) keeps the viewport's width, so
        // slide percentages resolve against it with no intrinsic-size loop;
        // the slides overflow it and the viewport scrolls them.
        fitContent={false}
        onKeyDown={onKeyDown}
      >
        {/* The explicit role keeps list semantics in Safari, which drops them without markers. */}
        <ul ref={listRef} role="list" className={styles.list}>
          {slides}
        </ul>
      </ScrollArea>
      <div className={styles.controls}>
        <p className={styles.count} aria-live="polite">
          {countText == null ? (
            // The thin spaces would turn the figures round in right-to-left text.
            <bdi dir="ltr">{`${formatInteger(state.current, locale)}${THIN}/${THIN}${formatInteger(total, locale)}`}</bdi>
          ) : (
            say(countText, state.current, total)
          )}
        </p>
        <div className={styles.pager}>
          <Button
            variant="outline"
            iconOnly
            icon="chevron_left"
            ref={prevRef}
            className={styles.prev}
            onClick={() => step(-1)}
          >
            {controlLabels[0]}
          </Button>
          <Button
            variant="outline"
            iconOnly
            icon="chevron_right"
            ref={nextRef}
            className={styles.next}
            onClick={() => step(1)}
          >
            {controlLabels[1]}
          </Button>
        </div>
      </div>
      {summarized ? (
        <p className={styles.printSummary}>
          {printMoreText == null ? (
            <bdi dir="ltr">{new Intl.NumberFormat(locale, { signDisplay: 'always', useGrouping: false }).format(total - 1)}</bdi>
          ) : (
            say(printMoreText, total - 1)
          )}
          {printUrl ? (
            <>
              {' '}
              (<span className={styles.printUrl}>{printUrl}</span>)
            </>
          ) : null}
        </p>
      ) : null}
    </section>
  )
}

/** The index of the first slide whose start is at or past the snapport's start. */
function firstInView(viewport: HTMLElement | null, list: HTMLElement | null): number {
  if (!viewport) return 0
  const port = snapportStart(viewport)
  const items = slidesOf(list)
  for (let index = 0; index < items.length; index += 1) {
    if (leadOf(items[index], port) >= -2) return index
  }
  return 0
}

/** Props for CarouselSlide: `li` props and, for photo slides, the photo's ratio. */
export type CarouselSlideProps = React.ComponentPropsWithRef<'li'> & {
  /**
   * The photo's width ÷ height (e.g. `3 / 2`). From 1024 px of container
   * the photo strip sizes the slide from it at the 480 px track height, so
   * nothing is cropped [D186].
   */
  ratio?: number
}

/** One slide. It snaps to its start; slides are focusable only through their own links. */
export function CarouselSlide(props: CarouselSlideProps) {
  const { ratio, className, style, ...rest } = props
  const ratioStyle =
    ratio == null ? style : ({ ...style, '--carousel-ratio': String(ratio) } as React.CSSProperties)
  return (
    <li
      {...rest}
      style={ratioStyle}
      className={className ? `${styles.slide} ${className}` : styles.slide}
    />
  )
}

/** Props for CarouselPhoto: the image, its ratio and the caption. */
export interface CarouselPhotoProps {
  /** The image source. */
  src: string
  /** The alternative text; empty only for a decorative photo. */
  alt: string
  /** The photo's own width ÷ height (e.g. `3 / 2`), so the strip never crops it. */
  ratio: number
  /** The caption: what to notice. Always visible, right-flush. */
  caption?: React.ReactNode
  /** The credit, in the same run: "Photo: Name / Program". */
  credit?: React.ReactNode
  /** Image `srcSet`, `sizes`, `loading` and other attributes. */
  imgProps?: Omit<React.ComponentPropsWithRef<'img'>, 'src' | 'alt'>
}

/**
 * A photo slide: a §8.5 photo Figure with the image at its own ratio and
 * the caption right-flush under it.
 */
export function CarouselPhoto(props: CarouselPhotoProps) {
  const { src, alt, ratio, caption, credit, imgProps } = props
  return (
    <CarouselSlide ratio={ratio}>
      <Figure kind="photo" className={styles.photo}>
        <FigureMedia>
          {/* Its aspect ratio is the slide's --carousel-ratio, mapped in the module. */}
          <img loading="lazy" decoding="async" {...imgProps} src={src} alt={alt} />
        </FigureMedia>
        {caption != null || credit != null ? (
          <FigureCaption credit={credit}>{caption}</FigureCaption>
        ) : null}
      </Figure>
    </CarouselSlide>
  )
}
