import { createEmailDemo } from '@/functions/createEmailDemo';
import { StatHero } from './StatHero';

export const DemoEmailStatHero = createEmailDemo(import.meta.url, StatHero, {
  name: 'Hero and inline',
  slug: 'hero',
});
