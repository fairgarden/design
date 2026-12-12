import { createDemo } from '@/functions/createDemo';
import { SkeletonRows } from './SkeletonRows';

export const DemoSkeletonRows = createDemo(import.meta.url, SkeletonRows, {
  name: 'Loading a list',
  slug: 'rows',
});
