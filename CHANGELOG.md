# Changelog

## 0.1.0-alpha.4

- `Accordion` and `FAQ` move between their triggers with the arrow keys again (ArrowDown and ArrowUp, or ArrowRight and ArrowLeft when horizontal), wrapping and skipping disabled ones, and Home and End go to the first and last. Base UI 1.8 had dropped this ([#9](https://github.com/fairgarden/design/pull/9))
- In a horizontal bar `Chart`, ArrowRight steps to the next category and ArrowLeft back, as in every other kind; they ran the other way ([#9](https://github.com/fairgarden/design/pull/9))
- In a multiple `Combobox`, Backspace in an empty input focuses the last chip instead of removing it, so a second Backspace removes it ([#9](https://github.com/fairgarden/design/pull/9))
- The chevron buttons of `Combobox` and `Autocomplete` are named by `triggerLabel` again, not by the field's label ([#9](https://github.com/fairgarden/design/pull/9))
- The arrow keys, Home and End in a `Select` skip its disabled items ([#9](https://github.com/fairgarden/design/pull/9))
- A `Search` with grouped suggestions narrows them as you type; every group used to stay listed whole ([#9](https://github.com/fairgarden/design/pull/9))
- `FormSummary` keeps focus when it appears after a failed submit; Base UI's `Form` moved it on to the first invalid field ([#9](https://github.com/fairgarden/design/pull/9))
- A `Dialog`'s backdrop covers the scrollbar gutter while the page is scroll-locked, so no strip of the page shows at its edge ([#9](https://github.com/fairgarden/design/pull/9))
- Following a `SectionBar` link moves focus to its section; after the browser's own jump to it, focus had fallen back to the page's body ([#9](https://github.com/fairgarden/design/pull/9))
- Each component page in the docs has an OpenGraph image of one of its demos, which also shows on its card in the section index ([#9](https://github.com/fairgarden/design/pull/9))
- Update dependencies, among them Recharts 3.11; tested with MapLibre 6.21 ([#10](https://github.com/fairgarden/design/pull/10))
- `Demo` renders its live component in `DemoFrame`, the docs engine's content frame: the preview hydrates with the page and keeps its state, its focus and what it has loaded when the code loads, so a `Map` in a demo no longer restarts its workers. `renderPreview` and `className` move from `DemoContent` and `DemoLoading` to `DemoFrame`, a demo factory of your own takes `DemoContentFrame`, and the `@fairgarden/docs` peer range is `^0.14.0-canary.1` ([#13](https://github.com/fairgarden/design/pull/13))
- A word or numeral on a solid accent fill reads at 4.5:1 or better on the light page grounds. A solid `Badge`'s label, the mark on the blob mount (`OrnamentBlob`, a hero `Stat`) and a solid `Button` given a green, blue or orange `secondary` take the text ink on that fill (`--role-solid-label`: the heading ink on green, 5.17:1) where they took the scale's own step 12 (3.90:1) ([#14](https://github.com/fairgarden/design/pull/14))
- A `block` `Card` draws its block edge in the heading ink. In the mid-gray of a 1px card edge the 3px and 8px sides read as a cast shadow ([#14](https://github.com/fairgarden/design/pull/14))
- A segmented `ToggleGroup` keeps its outline on its cells in a grid or column parent; it used to stretch across the row with an empty run after the last cell ([#14](https://github.com/fairgarden/design/pull/14))
- In a `CodeBlock` header the variant `Select` is as tall as the TS | JS switch beside it, and the controls fit a 320px page; a file name with no room left hides whole instead of showing one clipped letter ([#14](https://github.com/fairgarden/design/pull/14))
- In a `Table`, a sortable `numeric` column's label ends on its figures' edge: the sort glyph leads the label there instead of following it ([#14](https://github.com/fairgarden/design/pull/14))
- A `trailed` `SectionHeader` keeps its kicker's words whole on a narrow screen; the entry trail is clipped from its start instead of squeezing the kicker letter by letter ([#14](https://github.com/fairgarden/design/pull/14))
- A `Hero`'s explore rail stays in the gutter outside the container, so between 768px and 1248px its rotated label no longer crosses the photo and its media button ([#14](https://github.com/fairgarden/design/pull/14))
- A `Footer` contact link stays whole when it fits a line: the line breaks between an address and a phone number, not inside the number ([#14](https://github.com/fairgarden/design/pull/14))
- A `Pricing` matrix in its block form (below 360px) draws one total rule above its footer, not one over each stacked cell ([#14](https://github.com/fairgarden/design/pull/14))
- A `framed` `Quote` sets its glyph above the words below 360px, so the words take the frame's full width ([#14](https://github.com/fairgarden/design/pull/14))
- A `Footer`'s action blocks follow their row's width: they run 3-up from 944px of it and stack below, where they used to follow the viewport alone and could overlap in a narrow column on a wide screen ([#14](https://github.com/fairgarden/design/pull/14))
- An `entry` `Card` narrower than 288px goes compact (a 72px image, 12px padding, a smaller title), so its title keeps whole words; a `Hero`'s entry cards no longer break words in a narrow column ([#14](https://github.com/fairgarden/design/pull/14))
- In a `NavigationMenu` panel, hovering a link underlines it in the accent as well as changing its ink. On the white panel the hover ink alone sat 1.3:1 from the rest ink and was hard to see ([#14](https://github.com/fairgarden/design/pull/14))
- An `index` or `dropdown` panel of a `NavigationMenu` outside a `NavigationBar` opens at its trigger and keeps inside the page margin; it end-aligned to the menu's own list and could open far ahead of its trigger ([#14](https://github.com/fairgarden/design/pull/14))
- A `NavigationBar` over its fit budget drops the lockup's wordmark above the inline threshold too; its items used to run under the search trigger and the action ([#14](https://github.com/fairgarden/design/pull/14))
- In an `overview` panel the overview link's line starts level with the promo's image ([#14](https://github.com/fairgarden/design/pull/14))
- Email components, `@fairgarden/design/email/*`: the components an email needs, built on React Email (`react-email`, an optional peer) with the web components' names and props. Each resolves the web's role maps for its scope, so it looks as its web twin in every client that reads styles, with dark mode, hover, a phone layout, print (black and white, or color with `data-print="color"`) and a preview line that also opens the plain-text version ([#15](https://github.com/fairgarden/design/pull/15))
- A `Footer`'s legal row keeps `--font-weight-6` and a `Stat`'s unit its figure's leading in production builds, where the CSS loaded in an order that undid them ([#15](https://github.com/fairgarden/design/pull/15))

## 0.1.0-alpha.3

- `ScrollArea` scrolls natively, with the browser's own scrollbar, and no longer wraps Base UI's: its `Scrollbar`, `Thumb` and `Corner` parts, their data attributes and their CSS variables are gone, as the Scroll Area page lists. A horizontal scrollbar takes its room in the first paint, so `Table`, `Tabs`, `Carousel` and `NavigationMenu` no longer shift when they overflow ([#7](https://github.com/fairgarden/design/pull/7))
- Every scrollbar follows its surface: the thumb takes the rule color on the surface's own opaque track and steps to the heading ink on hover, at the platform's width ([#7](https://github.com/fairgarden/design/pull/7))
- `Carousel` slides snap on the line they rest on, and Previous, Next and the arrow keys land where a swipe would, with no second movement ([#7](https://github.com/fairgarden/design/pull/7))
- `wide` and `rail` Scroll Areas snap an item 16px inside their edge, one gap in, so it no longer sits under the edge rule; `--scroll-area-scroll-padding-inline` sets another inset ([#7](https://github.com/fairgarden/design/pull/7))
- A tap no longer flashes the browser's highlight; each control shows its own press state ([#7](https://github.com/fairgarden/design/pull/7))

## 0.1.0-alpha.2

- `utils/docs` builds a docs site on `@fairgarden/docs`, an optional peer: `createDemo`, `createTypes` and `createMdxComponents` render through `CodeBlock`, `Demo`, `TypesTable` and `FileTabs`. Code windows and loading states are in the first paint, so a page doesn't shift as it highlights ([#3](https://github.com/fairgarden/design/pull/3))
- `DocsLayout` lays out a docs site: `SidebarNav` beside the page, or in a drawer on phones; `TableOfContents` as a column from 1440px, or a bar above the page naming the current section; and a `SearchDialog` that expands out of its trigger ([#3](https://github.com/fairgarden/design/pull/3))
- `FileTabs` holds a set of documents in one frame, with optional controls at its side; `CodeBlock` and `Demo` use it ([#3](https://github.com/fairgarden/design/pull/3))
- Menus, selects, popovers (tails included), dialogs and drawers grow out of the control that opened them. `morph={false}` or `--fgd-outline-morph: none` opens and closes them at once instead; overlays no longer wipe in ([#3](https://github.com/fairgarden/design/pull/3))
- A hover or press fill that starts or ends at nothing switches at once, and a press swaps fill and label together, so no frame is see-through or low in contrast ([#3](https://github.com/fairgarden/design/pull/3))
- `Input` takes `chars`, its width in characters, and `Chart` animates only with `animate` ([#3](https://github.com/fairgarden/design/pull/3))
- Pages don't shift as they load: each web font has a fallback matched to its metrics, the page and `wide` and `rail` Scroll Areas always reserve their scrollbar gutter, and `Newsletter`'s card overlaps by a fixed depth ([#3](https://github.com/fairgarden/design/pull/3))
