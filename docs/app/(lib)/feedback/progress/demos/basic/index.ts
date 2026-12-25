import { createDemo } from '@/functions/createDemo';
import { ProgressBasic } from './ProgressBasic';

export const DemoProgressBasic = createDemo(import.meta.url, ProgressBasic, {
  name: 'Progress',
  slug: 'basic',
});
