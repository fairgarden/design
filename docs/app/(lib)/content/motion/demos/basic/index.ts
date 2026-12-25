import { createDemo } from '@/functions/createDemo';
import { MotionBasic } from './MotionBasic';

export const DemoMotionBasic = createDemo(import.meta.url, MotionBasic, {
  name: 'Motion',
  slug: 'basic',
});
