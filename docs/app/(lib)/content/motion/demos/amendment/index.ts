import { createDemo } from '@/functions/createDemo';
import { MotionAmendment } from './MotionAmendment';

export const DemoMotionAmendment = createDemo(import.meta.url, MotionAmendment, {
  name: 'An amendment',
  slug: 'amendment',
});
