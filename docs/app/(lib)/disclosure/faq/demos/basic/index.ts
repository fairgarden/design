import { createDemo } from '@/functions/createDemo';
import { FAQBasic } from './FAQBasic';

export const DemoFAQBasic = createDemo(import.meta.url, FAQBasic, {
  name: 'FAQ',
  slug: 'basic',
});
