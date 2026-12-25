import { createDemo } from '@/functions/createDemo';
import { CardBasic } from './CardBasic';

export const DemoCardBasic = createDemo(import.meta.url, CardBasic, {
  name: 'Card',
  slug: 'basic',
});
