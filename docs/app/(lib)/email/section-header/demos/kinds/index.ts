import { createEmailDemo } from '@/functions/createEmailDemo';
import { SectionHeaderKinds } from './SectionHeaderKinds';

export const DemoEmailSectionHeaderKinds = createEmailDemo(import.meta.url, SectionHeaderKinds, {
  name: 'Kinds',
  slug: 'kinds',
});
