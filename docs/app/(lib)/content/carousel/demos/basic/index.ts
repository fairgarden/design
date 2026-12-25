import { createDemo } from '@/functions/createDemo';
import { CarouselBasic } from './CarouselBasic';

export const DemoCarouselBasic = createDemo(import.meta.url, CarouselBasic, {
  name: 'Carousel',
  slug: 'basic',
});
