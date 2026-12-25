import { createDemo } from '@/functions/createDemo';
import { MenuBasic } from './MenuBasic';

export const DemoMenuBasic = createDemo(import.meta.url, MenuBasic, {
  name: 'Menu',
  slug: 'basic',
});
