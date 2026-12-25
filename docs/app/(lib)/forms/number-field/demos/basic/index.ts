import { createDemo } from '@/functions/createDemo';
import { NumberFieldBasic } from './NumberFieldBasic';

export const DemoNumberFieldBasic = createDemo(import.meta.url, NumberFieldBasic, {
  name: 'Number Field',
  slug: 'basic',
});
