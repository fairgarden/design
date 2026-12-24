/*
 * What TypeScript asks of the words, checked by `tsc -p test`: required with
 * the option that needs them, and welcome while it is off, so an option can
 * be conditional without its words being so too.
 */
import * as React from 'react'

import { Chip } from '../src/actions/chip'
import { CommentComposer, CommentFields, keepUntilPosted } from '../src/content/comments'
import type { TextMark } from '../src/content/mark'
import { PricingTier } from '../src/content/pricing'
import { TextDiff, type TextDiffRow } from '../src/content/text-diff'
import { Stat } from '../src/data/stat'
import { Table } from '../src/data/table'
import { Autocomplete } from '../src/forms/autocomplete'
import { Combobox } from '../src/forms/combobox'
import { Input } from '../src/forms/input'
import { NumberField } from '../src/forms/number-field'
import { Search } from '../src/forms/search'
import { Slider } from '../src/forms/slider'
import { Breadcrumb } from '../src/navigation/breadcrumb'
import { NavDrawer } from '../src/navigation/nav-drawer'
import { SidebarNav } from '../src/navigation/sidebar-nav'
import { TextToolbar, TextToolbarButton } from '../src/navigation/text-toolbar'
import { DialogClose } from '../src/overlays/dialog'
import { PopoverClose } from '../src/overlays/popover'
import { createPreviewCardHandle, PreviewCard, PreviewCardTrigger } from '../src/overlays/preview-card'
import { createTooltipHandle, Tooltip, TooltipTrigger } from '../src/overlays/tooltip'
import { AnnouncementBar } from '../src/page/announcement-bar'
import { Footer } from '../src/page/footer'
import { Newsletter } from '../src/page/newsletter'
import { SectionBar } from '../src/page/section-bar'

declare const on: boolean
declare const act: () => void
declare const maybe: boolean | undefined
declare const sidebar: React.ReactNode
declare const status: 'success' | 'warning' | undefined

const combobox = { items: [], emptyText: 'None', clearLabel: 'Clear', triggerLabel: 'Show options' }
const autocomplete = { items: [], emptyText: 'None', clearLabel: 'Clear' }
const search = { label: 'Search', clearLabel: 'Clear search' }
const bar = { label: 'In this section', breadcrumbLabel: 'Breadcrumb', current: 'Oaks' }
const path = { 'aria-label': 'Breadcrumb', items: [], current: 'Oaks' }
const drawer = { label: 'Menu', closeLabel: 'Close' }
const newsletter = {
  heading: 'News',
  emailLabel: 'Email Address',
  emailError: 'Enter an email address.',
  submitLabel: 'Subscribe',
  printUrl: 'example.org/news',
  printLabel: 'Subscribe at',
}

const redline = { deletedLabel: 'Deleted:', insertedLabel: 'Inserted:' }
declare const compared: TextDiffRow[]
declare const marked: TextMark[]
const composer = { label: 'Add a comment', submitLabel: 'Post Comment' }
const tools = { label: 'Formatting', hint: 'Select some words.' }
const hint = createTooltipHandle<{ rule: string }>()
const citation = createPreviewCardHandle<{ title: string }>()

/** One popup for many triggers: the payload has the same shape at both ends. */
export const detached = [
  <TooltipTrigger handle={hint} payload={{ rule: 'Water' }} />,
  <Tooltip handle={hint}>{({ payload }) => payload?.rule.toUpperCase()}</Tooltip>,
  <PreviewCardTrigger handle={citation} payload={{ title: 'Oaks' }} href="/oaks" />,
  <PreviewCard handle={citation}>{({ payload }) => payload?.title.toUpperCase()}</PreviewCard>,
  // @ts-expect-error a payload of another shape
  <TooltipTrigger handle={hint} payload={{ title: 'Oaks' }} />,
  // @ts-expect-error a payload of another shape
  <PreviewCardTrigger handle={citation} payload={{ rule: 'Water' }} href="/oaks" />,
]

/** An editor's toolbar: it says whether anything is selected, and the words are the editor's own. */
export const editing = [
  <TextToolbar {...tools} active={on} status={(range) => range?.words ?? 'Selected'}>
    <TextToolbarButton disabled={(range) => range === null} onAction={(range) => range?.words}>
      Bold
    </TextToolbarButton>
  </TextToolbar>,
  // @ts-expect-error there may be no range
  <TextToolbar {...tools} active={on} status={(range) => range.words} />,
  // @ts-expect-error there may be no range
  <TextToolbarButton onAction={(range) => range.words}>Bold</TextToolbarButton>,
]

/** A mark of one version of a changed text, or of one in each of its paragraphs. */
export const sides: TextMark[] = [
  { id: 'a', first: 0, last: 1, side: 'after' },
  { id: 'a', first: 0, last: 1, side: ['before', 'after'] },
  // @ts-expect-error one of the two
  { id: 'a', first: 0, last: 1, side: 'both' },
]

/** An action keeps its own arguments and answer round what is kept. */
export const posts: ((state: { error?: string }, form: FormData) => Promise<{ error?: string }>)[] = [
  keepUntilPosted('reply-42', async (_state: { error?: string }, form: FormData) => (form.has('body') ? {} : { error: 'Write something.' })),
]

export const conditional = [
  <TextDiff {...redline} before="Dues are $20." after="Dues are $25." />,
  <TextDiff {...redline} rows={compared} marks={on ? marked : undefined} markLabel="Commented:" />,
  <CommentComposer {...composer} onSubmit={act} />,
  <CommentComposer {...composer} action="/comments" />,
  <CommentComposer {...composer} action={act} onSubmit={on ? act : undefined} />,
  <CommentFields {...composer} required={maybe} />,
  <Chip onRemove={on ? act : undefined} removeLabel="Remove Oak">Oak</Chip>,
  <Stat label="Trees" value="12" delta={on ? '2 more' : undefined} deltaLabel="Up" />,
  <Combobox {...combobox} onCreate={on ? act : undefined} createText="Add" />,
  <NumberField kind={on ? 'stepper' : 'amount'} decrementLabel="Decrease" incrementLabel="Increase" />,
  <Search {...search} items={on ? [] : undefined} emptyText="None" submitLabel="Search" />,
  <Search {...search} seeAllHref={on ? () => '/' : undefined} seeAllText="See all" hideSubmit={on} submitLabel="Search" />,
  <Search {...search} kind={on ? 'boxed' : 'ruled'} items={on ? [] : undefined} emptyText="None" submitLabel="Search" />,
  <Breadcrumb {...path} kind={on ? 'inline' : 'staircase'} toggleLabel="Page path" overflowLabel="More levels" />,
  <Breadcrumb {...path} kind="staircase" withStaircase={on} toggleLabel="Page path" overflowLabel="More levels" />,
  <Table strategy={on ? 'scroll' : 'prioritize'} showAllLabel="Show All" showFewerLabel="Show Fewer" />,
  <PopoverClose render={on ? <button /> : undefined} label="Close" />,
  <DialogClose render={on ? <button /> : undefined} label="Close" />,
  <NavDrawer {...drawer} nav={on ? <SidebarNav items={[]} label="Docs" /> : undefined} navLabel="Main" />,
  <SidebarNav items={[]} label="Docs" collapsible={on} toggleLabel="Pages" />,
  <AnnouncementBar aria-label="Announcement" dismissible={on} dismissLabel="Dismiss">Closed</AnnouncementBar>,
  <Footer sitemap={on ? [] : undefined} sitemapLabel="Site" legal={on ? [] : undefined} legalLabel="Legal" />,
  <Footer newsletterUrl={on ? 'example.org/news' : undefined} newsletterUrlLabel="Newsletter" />,
  <SectionBar {...bar} sections={on ? [] : undefined} jumpLabel="Jump to" />,
  <SectionBar {...bar} items={on ? [] : undefined} toggleLabel="Page path" overflowLabel="More levels" />,
  <Newsletter {...newsletter} status={status} successTitle="Subscribed" />,
  <Slider defaultValue={20} />,
  // Passed on from a wrapper's own optional prop.
  <NavDrawer {...drawer} nav={sidebar} navLabel="Main" />,
  <Search {...search} loading={maybe} loadingText="Searching…" submitLabel="Search" hideSubmit={maybe} />,
  <Combobox {...combobox} loading={maybe} loadingText="Searching…" />,
  <Autocomplete {...autocomplete} loading={maybe} loadingText="Searching…" showTrigger={maybe} triggerLabel="Show" />,
  <Input type="password" reveal={maybe} revealLabels={['Show', 'Hide']} />,
  <Input butted="end" action={{ label: 'Send', busy: maybe, busyLabel: 'Sending…' }} />,
  <Newsletter {...newsletter} busy={maybe} busyLabel="Sending…" />,
  <SidebarNav items={[]} label="Docs" collapsible={maybe} toggleLabel="Pages" />,
  <AnnouncementBar aria-label="Announcement" dismissible={maybe} dismissLabel="Dismiss">Closed</AnnouncementBar>,
  <PricingTier recommended={maybe} badge="Recommended" />,
]

export const missing = [
  // @ts-expect-error the later version, or the comparison
  <TextDiff {...redline} before="Dues are $20." />,
  // @ts-expect-error one or the other
  <TextDiff {...redline} before="Dues are $20." after="Dues are $25." rows={compared} />,
  // @ts-expect-error markLabel
  <TextDiff {...redline} rows={compared} marks={marked} />,
  // @ts-expect-error something that posts it
  <CommentComposer {...composer} />,
  // @ts-expect-error a composer's button is off for an empty box instead
  <CommentComposer {...composer} onSubmit={act} required={false} />,
  // @ts-expect-error removeLabel
  <Chip onRemove={act}>Oak</Chip>,
  // @ts-expect-error removeLabel, even where the × is only sometimes there
  <Chip onRemove={on ? act : undefined}>Oak</Chip>,
  // @ts-expect-error deltaLabel
  <Stat label="Trees" value="12" delta="2 more" />,
  // @ts-expect-error createText
  <Combobox {...combobox} onCreate={act} />,
  // @ts-expect-error decrementLabel and incrementLabel
  <NumberField />,
  // @ts-expect-error navLabel, for the drawer's own list
  <NavDrawer {...drawer} nav={undefined} />,
  // @ts-expect-error navLabel, where there may be nothing to show in its place
  <NavDrawer {...drawer} nav={sidebar} />,
  // @ts-expect-error loadingText
  <Search {...search} loading={maybe} submitLabel="Search" />,
  // @ts-expect-error newsletterUrlLabel
  <Footer newsletterUrl="example.org/news" />,
  // @ts-expect-error successTitle
  <Newsletter {...newsletter} status={status} />,
  // @ts-expect-error thumbLabels
  <Slider defaultValue={[20, 80]} />,
]
