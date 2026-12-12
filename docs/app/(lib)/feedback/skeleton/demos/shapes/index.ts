import { createDemo } from '@/functions/createDemo';
import { SkeletonShapes } from './SkeletonShapes';

export const DemoSkeletonShapes = createDemo(import.meta.url, SkeletonShapes, {
  name: 'Text, boxes and controls',
  slug: 'shapes',
});
