import { createEmailDemo } from '@/functions/createEmailDemo';
import { EmailComplete } from './EmailComplete';

export const DemoEmailComplete = createEmailDemo(import.meta.url, EmailComplete, {
  name: 'A complete email',
  slug: 'complete',
});
