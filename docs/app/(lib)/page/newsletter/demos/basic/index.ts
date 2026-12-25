import { createDemo } from '@/functions/createDemo';
import { NewsletterBasic } from './NewsletterBasic';

export const DemoNewsletterBasic = createDemo(import.meta.url, NewsletterBasic, {
  name: 'Newsletter',
  slug: 'basic',
});
