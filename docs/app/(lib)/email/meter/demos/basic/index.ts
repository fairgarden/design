import { createEmailDemo } from '@/functions/createEmailDemo';
import { MeterBasic } from './MeterBasic';

export const DemoEmailMeterBasic = createEmailDemo(import.meta.url, MeterBasic, {
  name: 'Meter',
  slug: 'basic',
});
