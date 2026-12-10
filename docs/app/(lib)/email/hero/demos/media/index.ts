import { createEmailDemo } from '@/functions/createEmailDemo';
import { HeroMedia } from './HeroMedia';

export const DemoEmailHeroMedia = createEmailDemo(import.meta.url, HeroMedia, {
  name: 'The media hero',
  slug: 'media',
});
