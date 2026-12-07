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
- A demo keeps its preview mounted while it loads: the demo factories pass `@fairgarden/docs`' `hostContent`, so `DemoLoading` stays mounted and renders the loaded demo inside it, which renders only its code section (still from its own chunk). The frame, the variant Select and the live component render once, so the component keeps its state. `renderPreview` on `DemoLoading` also gets `{ loading }`, and its `className` can be a function of it. Needs `@fairgarden/docs` 0.14 ([fairgarden/docs#11](https://github.com/fairgarden/docs/pull/11)): the peer range is now `^0.14.0` ([#11](https://github.com/fairgarden/design/pull/11))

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
