import { createDemo } from '@/functions/createDemo';
import { FormReset } from './FormReset';

export const DemoFormReset = createDemo(import.meta.url, FormReset, {
  name: 'Starting again',
  slug: 'reset',
});
