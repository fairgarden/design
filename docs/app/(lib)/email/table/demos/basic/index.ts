import { createEmailDemo } from '@/functions/createEmailDemo';
import { TableBasic } from './TableBasic';

export const DemoEmailTableBasic = createEmailDemo(import.meta.url, TableBasic, {
  name: 'Table',
  slug: 'basic',
});
