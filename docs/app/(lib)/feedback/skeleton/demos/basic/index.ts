import { createDemo } from '@/functions/createDemo';
import { SkeletonBasic } from './SkeletonBasic';

export const DemoSkeletonBasic = createDemo(import.meta.url, SkeletonBasic, {
  name: 'Skeleton',
  slug: 'basic',
});
