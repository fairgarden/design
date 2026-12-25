import { createDemo } from '@/functions/createDemo';
import { ChartBasic } from './ChartBasic';

export const DemoChartBasic = createDemo(import.meta.url, ChartBasic, {
  name: 'Chart',
  slug: 'basic',
});
