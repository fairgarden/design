import { createDemo } from '@/functions/createDemo';
import { MarqueeBasic } from './MarqueeBasic';

export const DemoMarqueeBasic = createDemo(import.meta.url, MarqueeBasic, {
  name: 'Marquee',
  slug: 'basic',
});
