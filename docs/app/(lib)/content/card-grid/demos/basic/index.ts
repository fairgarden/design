import { createDemo } from '@/functions/createDemo';
import { CardGridBasic } from './CardGridBasic';

export const DemoCardGridBasic = createDemo(import.meta.url, CardGridBasic, {
  name: 'Card Grid',
  slug: 'basic',
});
