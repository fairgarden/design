import type { Metadata } from 'next'
import { MarkedText } from '@fairgarden/design/content/mark'
import { Chart } from '@fairgarden/design/data/chart'
import { CurrencyField } from '@fairgarden/design/forms/currency-field'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { NumberField } from '@fairgarden/design/forms/number-field'
import { Hero, HeroLockup } from '@fairgarden/design/page/hero'
import { SectionHeader } from '@fairgarden/design/page/section-header'
import { ClientProvider } from '@fairgarden/design/utils/ClientProvider'
import styles from './rtl.module.css'

export const metadata: Metadata = { title: 'Right to left', robots: { index: false, follow: false } }

const years = [
  { year: '2021', visitors: 120 },
  { year: '2022', visitors: 180 },
  { year: '2023', visitors: 210 },
  { year: '2024', visitors: 260 },
  { year: '2025', visitors: 340 },
]

/** Words in Arabic, and in Hebrew, with a few of each marked: in the middle of a line, and round a name in Latin letters. */
const marked = [
  { lang: 'ar', text: 'يسقي الأعضاء الحديقة باليد في الصباح الباكر.', words: 'الحديقة باليد' },
  { lang: 'he', text: 'חברי הגינה משקים ביד בשעות הבוקר המוקדמות.', words: 'משקים ביד' },
]

/** A number and an amount, each in its box as the page is sent. */
const Numbers = ({ testId, visitors, gift }: { testId: string; visitors: string; gift: string }) => (
  <form data-testid={testId}>
    <Field>
      <FieldLabel>{visitors}</FieldLabel>
      <NumberField kind="amount" name="visitors" defaultValue={1234} />
    </Field>
    <CurrencyField label={gift} currency="USD" name="gift" defaultValue={1234.5} />
  </form>
)

/**
 * A page in Arabic for what no demo shows right to left: the landing and
 * lockup titles, which set their own type, a highlight, whose bars are at the
 * ends of words that read right to left, a plot kept left to right, and
 * numbers, whose digits the browsers don't agree on by themselves (test.ts).
 * The same numbers are there in Haitian Creole, which `Intl` has no data for,
 * and in Bengali, whose digits Base UI doesn't know.
 * It isn't linked from the docs.
 */
export default function Page() {
  return (
    <ClientProvider locale="ar">
      <main lang="ar" dir="rtl">
        <Hero landing title="حديقة المجتمع تفتح أبوابها كل صباح للمتطوعين والجيران" lede="نزرع الخضروات والزهور معا في أرض مشتركة قرب النهر." />
        <Hero kind="illustrated" field="leaf" title={<HeroLockup caps="ازرعوا معنا في الأرض" accent="المشتركة" />} drawing={<svg viewBox="0 0 10 10" aria-hidden="true" />} />
        <div className={styles.section}>
          <SectionHeader heading="الحديقة في أرقام" lede="عدد الزوار في كل عام." />
          <div data-testid="time">
            <Chart
              kind="line"
              plotDirection="ltr"
              data={years}
              categoryKey="year"
              categoryLabel="العام"
              series={[{ key: 'visitors', name: 'الزوار' }]}
              valueLabel="الزوار"
              caption="تضاعف عدد الزوار ثلاث مرات تقريبا في خمسة أعوام."
              tableLabel="عرض البيانات"
            />
          </div>
          {marked.map(({ lang, text, words }) => {
            const from = text.indexOf(words)
            return (
              <p key={lang} lang={lang}>
                <MarkedText text={text} marks={[{ id: lang, first: 0, last: 0, from, to: from + words.length }]} markLabel={null} />
              </p>
            )
          })}
          <Numbers testId="ar" visitors="عدد الزوار" gift="التبرع" />
          <div lang="en" dir="ltr">
            <SectionHeader heading="Community garden" lede="The same page, in English." />
          </div>
          <div lang="ht" dir="ltr">
            <ClientProvider locale="ht">
              <Numbers testId="ht" visitors="Vizitè" gift="Don" />
            </ClientProvider>
          </div>
          <div lang="bn" dir="ltr">
            <ClientProvider locale="bn">
              <Numbers testId="bn" visitors="দর্শনার্থী" gift="দান" />
            </ClientProvider>
          </div>
        </div>
      </main>
    </ClientProvider>
  )
}
