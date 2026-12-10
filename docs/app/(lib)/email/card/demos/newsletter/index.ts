import { createEmailDemo } from '@/functions/createEmailDemo';
import { CardNewsletter } from './CardNewsletter';

export const DemoEmailCardNewsletter = createEmailDemo(import.meta.url, CardNewsletter, {
  name: 'A newsletter digest',
  slug: 'newsletter',
});
