import { createDemo } from '@/functions/createDemo';
import { EmptyStateBasic } from './EmptyStateBasic';

export const DemoEmptyStateBasic = createDemo(import.meta.url, EmptyStateBasic, {
  name: 'Empty State',
  slug: 'basic',
});
