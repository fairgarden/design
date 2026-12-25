import { createDemo } from '@/functions/createDemo';
import { StatBasic } from './StatBasic';

export const DemoStatBasic = createDemo(import.meta.url, StatBasic, {
  name: 'Stat',
  slug: 'basic',
});
