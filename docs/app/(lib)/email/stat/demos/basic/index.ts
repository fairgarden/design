import { createEmailDemo } from '@/functions/createEmailDemo';
import { StatBasic } from './StatBasic';

export const DemoEmailStatBasic = createEmailDemo(import.meta.url, StatBasic, {
  name: 'Stat',
  slug: 'basic',
});
