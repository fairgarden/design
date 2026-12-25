import { createDemo } from '@/functions/createDemo';
import { FormBasic } from './FormBasic';

export const DemoFormBasic = createDemo(import.meta.url, FormBasic, {
  name: 'Form',
  slug: 'basic',
});
