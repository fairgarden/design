import type { Metadata } from 'next'
import { Chart } from '@fairgarden/design/data/chart'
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

/**
 * A page in Arabic for what no demo shows right to left: the landing and
 * lockup titles, which set their own type, and a plot kept left to right
 * (test.ts). It isn't linked from the docs.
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
          <div lang="en" dir="ltr">
            <SectionHeader heading="Community garden" lede="The same page, in English." />
          </div>
        </div>
      </main>
    </ClientProvider>
  )
}
