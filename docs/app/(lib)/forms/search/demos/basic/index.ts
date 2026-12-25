import { createDemo } from '@/functions/createDemo';
import { SearchBasic } from './SearchBasic';

export const DemoSearchBasic = createDemo(import.meta.url, SearchBasic, {
  name: 'Search',
  slug: 'basic',
});
