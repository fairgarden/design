import { createDemo } from '@/functions/createDemo';
import { NavigationMenuBasic } from './NavigationMenuBasic';

export const DemoNavigationMenuBasic = createDemo(import.meta.url, NavigationMenuBasic, {
  name: 'Navigation Menu',
  slug: 'basic',
});
