import { createDemo } from '@/functions/createDemo';
import { NavDrawerSite } from './NavDrawerSite';

export const DemoNavDrawerSite = createDemo(import.meta.url, NavDrawerSite, {
  name: 'The drawer',
  slug: 'drawer',
});
