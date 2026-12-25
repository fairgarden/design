import { createDemo } from '@/functions/createDemo';
import { MeterBasic } from './MeterBasic';

export const DemoMeterBasic = createDemo(import.meta.url, MeterBasic, {
  name: 'Meter',
  slug: 'basic',
});
