import { createDemo } from '@/functions/createDemo';
import { MarkBasic } from './MarkBasic';

export const DemoMarkBasic = createDemo(import.meta.url, MarkBasic, {
  name: 'Mark',
  slug: 'basic',
});
