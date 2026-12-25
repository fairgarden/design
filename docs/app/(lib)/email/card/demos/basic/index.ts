import { createEmailDemo } from '@/functions/createEmailDemo';
import { CardBasic } from './CardBasic';

export const DemoEmailCardBasic = createEmailDemo(import.meta.url, CardBasic, {
  name: 'Card',
  slug: 'basic',
});
