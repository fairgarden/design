import { createDemo } from '@/functions/createDemo';
import { TooltipShared } from './TooltipShared';

export const DemoTooltipShared = createDemo(import.meta.url, TooltipShared, {
  name: 'One tooltip for many controls',
  slug: 'shared',
});
