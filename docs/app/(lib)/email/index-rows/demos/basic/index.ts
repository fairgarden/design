import { createEmailDemo } from '@/functions/createEmailDemo';
import { IndexRowsBasic } from './IndexRowsBasic';

export const DemoEmailIndexRowsBasic = createEmailDemo(import.meta.url, IndexRowsBasic, {
  name: 'Index Rows',
  slug: 'basic',
});
