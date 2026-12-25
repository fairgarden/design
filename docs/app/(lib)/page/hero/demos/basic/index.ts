import { createDemo } from '@/functions/createDemo';
import { HeroBasic } from './HeroBasic';

export const DemoHeroBasic = createDemo(import.meta.url, HeroBasic, {
  name: 'Hero',
  slug: 'basic',
});
