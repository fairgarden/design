import { createEmailDemo } from '@/functions/createEmailDemo';
import { SpecGridBasic } from './SpecGridBasic';

export const DemoEmailSpecGridBasic = createEmailDemo(import.meta.url, SpecGridBasic, {
  name: 'Spec Grid',
  slug: 'basic',
});
