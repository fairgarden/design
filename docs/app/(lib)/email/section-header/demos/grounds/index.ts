import { createEmailDemo } from '@/functions/createEmailDemo';
import { SectionHeaderGrounds } from './SectionHeaderGrounds';

export const DemoEmailSectionHeaderGrounds = createEmailDemo(import.meta.url, SectionHeaderGrounds, {
  name: 'On grounds',
  slug: 'grounds',
});
