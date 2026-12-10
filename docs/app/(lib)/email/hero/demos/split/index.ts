import { createEmailDemo } from '@/functions/createEmailDemo';
import { HeroSplit } from './HeroSplit';

export const DemoEmailHeroSplit = createEmailDemo(import.meta.url, HeroSplit, {
  name: 'Split photo',
  slug: 'split',
});
