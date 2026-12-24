import { createDemo } from '@/functions/createDemo';
import { AppLayoutStep } from './AppLayoutStep';

export const DemoAppLayoutStep = createDemo(import.meta.url, AppLayoutStep, {
  name: 'A step',
  slug: 'step',
});
