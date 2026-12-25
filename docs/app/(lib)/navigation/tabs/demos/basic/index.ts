import { createDemo } from '@/functions/createDemo';
import { TabsBasic } from './TabsBasic';

export const DemoTabsBasic = createDemo(import.meta.url, TabsBasic, {
  name: 'Tabs',
  slug: 'basic',
});
