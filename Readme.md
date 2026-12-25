# FairGarden Design System

<!-- fg:version -->

Version **0.1.0-alpha.11**

<!-- /fg:version -->

## Stack

- **React 19** and **Base UI** (`@base-ui/react`, a peer dependency): unstyled, accessible primitives under every interactive component.
- **CSS Modules plus CVA** (`class-variance-authority`): one module per component, one class per variant value, typed variant axes, all in cascade layers (`reset, tokens, theme, roles, base, variants, compounds, scales, states, print`).
- **Open Props** for the tokens that hold no color. A step the system adds between two Open Props steps is named by its position (`--size-px-2-5` sits halfway between `--size-px-2` and `--size-px-3`); every other FairGarden-only token takes `--fgd-*`. Text sizes are in rem, spacing in px.
- **Radix Colors**: the 31 standard scales as one unified `--{scale}{step}` set (no alpha scales). Light and dark swap the values, never the names: `data-theme="light|dark"` on `html` forces a mode, otherwise the OS `prefers-color-scheme` decides. Components read only scale steps and role variables (`--primary1…12`, `--secondary1…12`, `--role-*`) and never see the mode. Every component takes `primary` and `secondary` scale props; grounds (`Ground`: 8 page grounds, the `night` band, 7 fields) set them for a region.
- **Material Symbols** (Rounded, FILL 0 by default) compiled to inline SVG paths by `scripts/build-icons.js`; no icon font.
- **Recharts** for charts (SVG, role colors, opaque fills, pattern defs, no animation unless motion is allowed).
- **MapLibre GL + Protomaps + OpenStreetMap** for maps: `maplibre-gl`, `pmtiles`, and `@protomaps/basemaps` are optional peer dependencies, loaded dynamically by `Map`. Install them only if you use it.
- **Fonts** (SIL OFL, self-hosted via Fontsource): Fraunces, Source Serif 4, Figtree, and IBM Plex Mono.
- **PostCSS** (`postcss-import`, `@csstools/postcss-global-data`, `postcss-custom-media`), TypeScript, ESLint, and Prettier.

## Usage

```bash
pnpm add @fairgarden/design @base-ui/react
# only for Map:
pnpm add maplibre-gl pmtiles @protomaps/basemaps
# only for Code Block, Demo, Types Table, Search Dialog and utils/docs:
pnpm add @fairgarden/docs@^0.14.0-canary.1
```

```tsx
// app shell, once
import '@fairgarden/design/utils/global.css'
import '@fairgarden/design/utils/fonts'
import { ClientProvider } from '@fairgarden/design/utils/ClientProvider'

// anywhere
import { Button } from '@fairgarden/design/actions/button'

<ClientProvider locale="en-US">
  <Button variant="solid">Sign Up</Button>
</ClientProvider>
```

Each component is imported from its own path, `@fairgarden/design/<category>/<name>`: the category folder, then the component's name in kebab case (`@fairgarden/design/forms/number-field` exports `NumberField`). The shared utilities stay at `@fairgarden/design/utils/<name>` and the generated icon paths at `@fairgarden/design/icons/paths`.

## Components

| Category | Components (import path `@fairgarden/design/<category>/…`) |
| --- | --- |
| `foundations` | Ground (`ground`), Icon (`icon`), Separator (`separator`), Sticker (`sticker`), Expanding Box (`expanding-box`), Outline Morph (`outline-morph`: the trigger's focus ring growing into its popup's frame, on by default in every overlay a focusable trigger opens and off with `morph={false}` or `--fgd-outline-morph: none`; `useOutlineMorph` and its parts morph a popup of your own) |
| `actions` | Button (`button`), Link (`link`), Toggle (`toggle`), Toggle Group (`toggle-group`), Chip (`chip`) |
| `navigation` | Navigation Menu (`navigation-menu`), Navigation Bar (`navigation-bar`), Nav Drawer (`nav-drawer`), Breadcrumb (`breadcrumb`), Pagination (`pagination`), Tabs (`tabs`), File Tabs (`file-tabs`: the folder-tab header Code Block and Demo use, with optional `controls` at its end and a busy `status`; no docs engine needed), Toolbar (`toolbar`), Text Toolbar (`text-toolbar`: what can be done with selected words), Sidebar Nav (`sidebar-nav`: the docs page tree, from plain data, in the Docs Layout's column and drawer; an app's pages with icons, counts, and statuses, the column closing to a rail), Account Menu (`account-menu`: who is signed in, at the bar's end: their links, the way out, and their preferences), Notification Menu (`notification-menu`: the bell with the unread count beside it, the list in a popover, `NotificationList` for a page of its own), Tree (`tree`: folders and documents, a bylaws outline, as an ARIA tree), Stepper (`stepper`: where a multistep form stands), Table of Contents (`table-of-contents`: "On this page" as a list, or with `kind="bar"` the compact bar that names the section in view and opens the list; with the `useActiveHeading` scrollspy hook) |
| `forms` | Field (`field`), Fieldset (`fieldset`), Form (`form`), Input (`input`), Number Field (`number-field`), Select (`select`), Combobox (`combobox`), Autocomplete (`autocomplete`), Search (`search`), Checkbox (`checkbox`), Checkbox Group (`checkbox-group`), Radio (`radio`), Radio Group (`radio-group`), Switch (`switch`), Slider (`slider`), Date Field (`date-field`: `DateField`, `DateRangeField`, `TimeField`, and the `Calendar`, in the locale), File Upload (`file-upload`: a drop zone and the list of attached files), Currency Field (`currency-field`: money in the locale's marks, and the `AmountPicker`), Address Field (`address-field`: an address in its country's order) |
| `feedback` | Alert (`alert`), Badge (`badge`), Tag (`tag`), Avatar (`avatar`), Progress (`progress`), Meter (`meter`), Skeleton (`skeleton`), Toast (`toast`) |
| `overlays` | Dialog (`dialog`), Alert Dialog (`alert-dialog`), Popover (`popover`), Preview Card (`preview-card`), Menu (`menu`), Context Menu (`context-menu`), Menubar (`menubar`), Tooltip (`tooltip`), Docked Panel (`docked-panel`: a panel at the window's edge that leaves the page in use), Search Dialog (`search-dialog`) |
| `disclosure` | Accordion (`accordion`), Collapsible (`collapsible`), FAQ (`faq`) |
| `page` | Record Header (`record-header`: the top of an app's record page), Hero (`hero`), Footer (`footer`), Section Bar (`section-bar`), Section Divider (`section-divider`), Section Header (`section-header`), CTA Block (`cta-block`), Newsletter (`newsletter`), Marquee (`marquee`), Announcement Bar (`announcement-bar`), App Layout (`app-layout`: an app's frame, its pages in a sidebar from 1024 px and a drawer below it, the page between equal margins, and a place for what stands in for the next page), Docs Layout (`docs-layout`: the documentation frame, with a sidebar from 1024 px, a drawer below it, and a contents column from 1440 px, the contents bar sticky under the header below it) |
| `content` | Card (`card`), Card Grid (`card-grid`), Feature Grid (`feature-grid`), Carousel (`carousel`), Quote (`quote`), Index Rows (`index-rows`), Profile (`profile`), Pricing (`pricing`), Timeline (`timeline`), Empty State (`empty-state`), Code Block (`code-block`), Demo (`demo`), Types Table (`types-table`), Activity Feed (`activity`), Comments (`comments`), Motion (`motion`: a motion's status and tally, and the `Ballot`), Membership Card (`membership-card`: printed at wallet size, or two-sided to fold), Connections (`connections`: connected services and where each stands), Text Diff (`text-diff`: two versions of a text as a redline, or side by side, unchanged sections folded; `diffText` gives the changes as data), Mark (`mark`: words highlighted, such as those people commented on), Annotated Text (`annotated-text`: finds the words somebody selects in a text, for an app to keep) |
| `data` | Table (`table`), Editable Table (`editable-table`: cells edited in place on a wide screen, each row in a sheet on a phone, with a filter), Filter Bar (`filter-bar`: filters above a list, and the `SelectionBar`), Sortable List (`sortable-list`), Ledger (`ledger`: budget lines and transactions), Pipeline (`pipeline`: stages side by side, one at a time on a phone), Event Calendar (`event-calendar`: a month of events, and `AddToCalendar`), Scroll Area (`scroll-area`), Spec Grid (`spec-grid`), Spec List (`spec-list`), Spec Sheet (`spec-sheet`), Figure (`figure`), Stat (`stat`), Chart (`chart`), Map (`map`) |
| `email` | See [Email, with `react-email`](#email-with-react-email) |

### With `@fairgarden/docs`

`@fairgarden/docs` is an optional peer dependency (`^0.14.0-canary.1`, the `canary` release; `latest` is still 0.13.4, outside the range). Four components and one utility are built on the docs engine and import it directly; no other module does, so install it only if you use them:

| Import path | Exports |
| --- | --- |
| `@fairgarden/design/content/code-block` | `CodeBlock`: a Content component for `CodeHighlighter`. It calls `useCode(props)` and renders the engine's highlighted files, variants, TS \| JS transform, copy, swap, and window. `CodeBlockLazy` is the same in its own chunk, and `CodeBlockLoading` its light loading state (the precomputed fallback in the same frame). Copies confirm with a toast through a `ToastProvider` (`feedback/toast`) in the app shell; without one they're silent. |
| `@fairgarden/design/content/demo` | `DemoFrame`: the demo factories' frame. It renders the live component, with the variant Select and any runtime error, above the code; `renderPreview` wraps the preview (an iframe, say). `DemoContent`: the demo factories' content. It calls `useDemo(props)` and renders the Code Block's code section. `DemoLazy` and `DemoLoading` as above. |
| `@fairgarden/design/content/types-table` | `TypesTable` and `TypePre`: the types factories' API table (through `useTypes`) and type signatures. |
| `@fairgarden/design/overlays/search-dialog` | `SearchDialog`: the header search. It calls `useSearch` over your `sitemap` loader and renders the engine's results, with your words for its label, close button, empty message, and count; a chosen row calls `onNavigate(href, result)` with `buildResultUrl(result)`, so pass your router: `onNavigate={(href) => router.push(href)}`. |
| `@fairgarden/design/utils/docs` | `createDemo`, `createDemoWithVariants`, `createTypes`, `createMultipleTypes` (the engine's factories prewired with the components above; `createDemoFactory`, `createDemoWithVariantsFactory`, `createTypesFactory`, and `createMultipleTypesFactory` take overrides) and `createMdxComponents({ Link, Image, components, … })` (the MDX map: fenced blocks as Code Blocks, headings, links, prose). `toSidebarItems(sitemap)` maps the engine's sitemap to the Sidebar Nav's page tree. Each also has its own path: `…/utils/docs/createDemo`, `…/createTypes`, `…/createMdxComponents`, `…/toSidebarItems`. |

None of them contains framework code: pass navigation in (`onNavigate`, `Link`). Put the engine's `CodeProviderLazy` (`@fairgarden/docs/CodeProvider`) in your root layout, so code the browser produces is highlighted too. Under it, put `CodeBlockWordsProvider` (`@fairgarden/design/content/code-block/CodeBlockWords`) and, for types tables, `TypesTableWordsProvider` (`@fairgarden/design/content/types-table/TypesTableWords`), with your site's words: the engine renders these components itself, so they can't take words as props, and without the providers they throw.

**Utilities** (`@fairgarden/design/utils/…`): the global stylesheet (`global.css`), the fonts (`fonts`), `ClientProvider`, the pattern tiles (`pattern.module.css`), the type roles (`type.module.css`), the syntax tiers for code outside a Code Block (`syntax.module.css`), the line styles (`line.module.css`), ornaments (`Ornament`), the navigation data type (`navigation`) and the docs factories (`docs`, above).

### Email, with `react-email`

`react-email` (React Email 6, [react.email](https://react.email)) is an optional peer dependency too. The `email` category is a subset of the components built on React Email's primitives, with the same names and props as on the web:

```bash
pnpm add react-email
```

```tsx
import { render } from 'react-email'
import { Button } from '@fairgarden/design/email/button'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Text } from '@fairgarden/design/email/text'

const html = await render(
  <Email lang="en" preview="Your gift of $250 arrived. Thank you.">
    <Section>
      <Text type="display">Thank you, Maya</Text>
      <Text>Your gift of $250 arrived on December 9. This email is your receipt.</Text>
      <Button href="https://example.org/account/giving">Manage Your Gift</Button>
    </Section>
  </Email>
)
```

An email client resolves no custom properties and reads few stylesheets, so `Email` (`email/email`, every email's root) resolves the role maps for each component in its own scope, exactly as `roles.css` does on the web (`utils/email/cascade.ts` runs the rules `scripts/build-email-rules.js` transcribes from `utils/theme.css` and `utils/roles.css`), inlines the light-mode result and writes the dark maps, hover states, and narrow layout into the head. Because a React Server Components environment (a Next.js route handler, for one) has no context, `Email` hands each component its scope by expanding the tree before React renders it, as React Email's Tailwind does: a component of your own inside an `Email` can't use hooks. Emails print as the web does (`utils/print.css`): black on white by default, or in color with `print="color"`, which is the `html` element's `data-print` attribute, so a rendered email can be switched after. The preview line also opens the plain-text version, where clients such as Thunderbird read their preview from, and every image is sized and described, so an email reads with images blocked. The docs' parity tests (`docs/app/parity`) compare every email component with its web twin in a browser, in both modes, at both widths and in print.

| Import path `@fairgarden/design/email/…` | Exports |
| --- | --- |
| `email` | `Email`: every email's root. React Email's `Html`, `Head`, `Preview`, and `Body` around the page ground (`ground`, the scales), `appearance` (`auto` follows the reader's color scheme, `light`), `fontOrigin` (where the webfonts load from; jsDelivr's mirror of the Fontsource packages by default, `null` for none). |
| `ground`, `section`, `stack`, `columns`, `inline` | `Ground` (bands: the page grounds and `night`; fields), and the email's layout: `Section` (the 600 px column, inset by the page margin), `Stack`, `Columns` (equal columns, stacking below 480 px) and `Inline` (a row, as of buttons). |
| `text`, `list`, `image` | `Text`: the type roles of `utils/type.module.css` as a component (`type`, `tone`, a `runIn` lead, `lines`). `List`: bulleted and numbered lists, as the web's prose lists. `Image`: a picture at its size or filling its column, in the photo or round frame, on a plate for a logo. |
| `button`, `link`, `separator`, `lockup` | `Button`, `Link`, `Separator`, and `Lockup` (an organization's mark on its plate beside its name). |
| `badge`, `alert`, `meter` | `Badge`, `Alert`, `Meter`. |
| `hero`, `card`, `quote`, `profile` | `Hero` (an email's opening), `Card` and its parts, `Quote` and its parts, `Profile` and its parts (bylines, sign-offs, contacts). |
| `stat`, `spec-list`, `spec-grid`, `table`, `index-rows` | `StatBlock` and `Stat`, `SpecList` and `SpecListItem`, `SpecGrid` and `SpecGridItem`, `Table` and its parts, `IndexRows` and its parts. |
| `section-header`, `cta-block`, `footer` | `SectionHeader`, `CTABlock`, `Footer`, and `FooterBlock`. |
| `text-diff`, `motion`, `transaction-list`, `add-to-calendar`, `membership-card` | `TextDiff` (an amendment's redline), `Motion` and its parts (a meeting's results), `TransactionList` and `Transaction` (receipts), `AddToCalendar` and `eventTime` (invitations), `MembershipCard` and its parts, two-sided with `MembershipCardSides` (a member's card). |

Each takes its web twin's name and the props that mean something in an email; what an email can't do (focus and pressed states, disabled controls, forms, and the SVG ornaments and patterns that Gmail and Outlook on Windows drop) each component's docs page lists.

## Development

- `pnpm --filter @fairgarden/design build`: generates the color and icon files, the CSS Module typings, then compiles `src/` with `tsc` and PostCSS into one folder per category (`foundations/`, `actions/` … `data/`, `email/`), `utils/` and `icons/` at the package root. The email components' role rules (`src/utils/email/rules.ts`) and scale values (`src/utils/email/colors.ts`) are generated with the colors.
- `pnpm --filter @fairgarden/design lint`, which also finds words written into a component (`eslint-rules/no-baked-text.js`): every one is a prop.
- `pnpm --filter @fairgarden/design test`: what the components render on a server, what TypeScript asks of their words (`test/props.tsx`) and the lint rule. It compiles `src/` as it goes, so it needs no build. The components' behavior in a browser is tested in `docs/`.
- `next` is a dev dependency though no module imports it: it gives this package and its docs the same copy of `@fairgarden/docs`, whose contexts they share. With two copies, the docs' code blocks don't find their provider.
- Source layout: `src/<category>/<name>/` holds `<Name>.tsx`, `<name>.module.css` (with its generated `.d.ts`), and `index.ts`; the shared utilities are in `src/utils/` and the generated icons in `src/icons/`.
- `pnpm lint:style`: the writing style of the docs and of the comments their type tables are made of. It is [Vale](https://vale.sh) with the rules in `vale/FairGarden/`, which the package ships for apps to use, and it is fetched the first time. `pnpm lint:style <file>` checks one file, with suggestions. `pnpm test:style` tests the rules against the examples each one carries, so a new rule needs both a sentence it finds and one it leaves alone.
- The design system's rules are in the docs: numbered on the System pages (`docs/app/(lib)/system/`), all listed on the last of them, Rules and terms, and in each component's System section. Write one as `<Rule id="COLOR-3">**The rule.** Why.</Rule>` and cite it by its number. After changing one, run `pnpm system:write` in `docs/`; `pnpm lint` there checks the numbers, the links, and that every component has its section.
- Documentation site in `docs/` (`@fairgarden/design-docs`, port 3032): `pnpm --filter @fairgarden/design-docs dev`. It compiles `src/` directly through tsconfig paths, with one section per category (`docs/app/<category>/<name>/`). After changing a component's props or adding a page, run `pnpm validate` in `docs/` to regenerate the `types.md` files and the section indexes.

Install dependencies from the monorepo root only.

<!-- fg:releasing -->

## Releasing

This module releases on its own. `0.1.0-alpha.11` is what main is working towards,
not what is published — the version here is always the next one. Its release
notes are the top section of `CHANGELOG.md`, where every pull request adds a
line linking itself.

1. **Publish it.** Run the *Publish* workflow from the Actions tab, picking the
   dist tag. It refuses if that version is already on npm. Once it is out, open
   pull requests are held — their changelog check fails — so nothing is noted
   under a version that has already shipped.
2. **Start the next version.** `pnpm next-version` opens a pull request moving
   main to `0.1.0-alpha.12` and starting its section of the
   changelog, or `pnpm next-version --id rc` to change identifier. Merging it
   lifts the hold. A prerelease gets no maintenance branch; there is no
   released line behind it yet.

A held pull request goes on once it is brought up to date with main and its
line is moved into the new version's section.

Every push to main publishes `@fairgarden/design@canary`. A canary is not a release and
carries no promise; it is there so main can be tried without a checkout.

<!-- /fg:releasing -->
