import { createDemo } from '@/functions/createDemo';
import { FieldBasic } from './FieldBasic';

export const DemoFieldBasic = createDemo(import.meta.url, FieldBasic, {
  name: 'Field',
  slug: 'basic',
});
