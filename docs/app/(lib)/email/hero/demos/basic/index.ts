import { createEmailDemo } from '@/functions/createEmailDemo';
import { HeroBasic } from './HeroBasic';

export const DemoEmailHeroBasic = createEmailDemo(import.meta.url, HeroBasic, {
  name: 'Hero',
  slug: 'basic',
});
