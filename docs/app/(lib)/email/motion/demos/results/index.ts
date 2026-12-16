import { createEmailDemo } from '@/functions/createEmailDemo';
import { MotionResults } from './MotionResults';

export const DemoEmailMotionResults = createEmailDemo(import.meta.url, MotionResults, {
  name: 'Meeting results',
  slug: 'results',
});
