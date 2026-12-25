import { createDemo } from '@/functions/createDemo';
import { CollapsibleBasic } from './CollapsibleBasic';

export const DemoCollapsibleBasic = createDemo(import.meta.url, CollapsibleBasic, {
  name: 'Collapsible',
  slug: 'basic',
});
