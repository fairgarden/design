import { createDemo } from '@/functions/createDemo';
import { AppLayoutBasic } from './AppLayoutBasic';

export const DemoAppLayoutBasic = createDemo(import.meta.url, AppLayoutBasic, {
  name: 'App Layout',
  slug: 'basic',
});
