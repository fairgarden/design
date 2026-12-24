import { createDemo } from '@/functions/createDemo';
import { AppLayoutPending } from './AppLayoutPending';

export const DemoAppLayoutPending = createDemo(import.meta.url, AppLayoutPending, {
  name: 'The next page on its way',
  slug: 'pending',
});
