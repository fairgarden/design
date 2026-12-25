import { Chart } from '@fairgarden/design/data/chart'

const visits = [
  { month: 'Apr', visitors: 1840 },
  { month: 'May', visitors: 2960 },
  { month: 'Jun', visitors: 3410 },
  { month: 'Jul', visitors: 3125 },
]

export function ChartBasic() {
  return (
    <Chart
      data={visits}
      categoryKey="month"
      categoryLabel="Month"
      series={[{ key: 'visitors', name: 'Visitors' }]}
      caption="Visits peaked in June."
      tableLabel="Show Data Table"
    />
  )
}
