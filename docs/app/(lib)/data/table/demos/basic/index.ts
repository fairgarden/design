import { createDemo } from '@/functions/createDemo';
import { TableBasic } from './TableBasic';

export const DemoTableBasic = createDemo(import.meta.url, TableBasic, {
  name: 'Table',
  slug: 'basic',
});
