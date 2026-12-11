import { createEmailDemo } from '@/functions/createEmailDemo';
import { ColumnsStacking } from './ColumnsStacking';

export const DemoEmailColumnsStacking = createEmailDemo(import.meta.url, ColumnsStacking, {
  name: 'Equal columns',
  slug: 'stacking',
});
