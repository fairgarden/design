import { createEmailDemo } from '@/functions/createEmailDemo';
import { HeroOpening } from './HeroOpening';

export const DemoEmailHeroOpening = createEmailDemo(import.meta.url, HeroOpening, {
  name: 'A receipt opens',
  slug: 'opening',
});
