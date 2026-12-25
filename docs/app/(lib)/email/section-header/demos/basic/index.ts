import { createEmailDemo } from '@/functions/createEmailDemo';
import { SectionHeaderBasic } from './SectionHeaderBasic';

export const DemoEmailSectionHeaderBasic = createEmailDemo(import.meta.url, SectionHeaderBasic, {
  name: 'Section Header',
  slug: 'basic',
});
