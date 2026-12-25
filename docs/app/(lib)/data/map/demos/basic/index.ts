import { createDemo } from '@/functions/createDemo';
import { MapBasic } from './MapBasic';

export const DemoMapBasic = createDemo(import.meta.url, MapBasic, {
  name: 'Map',
  slug: 'basic',
});
