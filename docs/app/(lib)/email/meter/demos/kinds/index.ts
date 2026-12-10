import { createEmailDemo } from '@/functions/createEmailDemo';
import { MeterKinds } from './MeterKinds';

export const DemoEmailMeterKinds = createEmailDemo(import.meta.url, MeterKinds, {
  name: 'Kinds',
  slug: 'kinds',
});
