import { createDemo } from '@/functions/createDemo';
import { BreadcrumbBasic } from './BreadcrumbBasic';

export const DemoBreadcrumbBasic = createDemo(import.meta.url, BreadcrumbBasic, {
  name: 'Breadcrumb',
  slug: 'basic',
});
