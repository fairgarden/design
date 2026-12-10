import { createEmailDemo } from '@/functions/createEmailDemo';
import { StackGaps } from './StackGaps';

export const DemoEmailStackGaps = createEmailDemo(import.meta.url, StackGaps, {
  name: 'Gaps',
  slug: 'gaps',
});
