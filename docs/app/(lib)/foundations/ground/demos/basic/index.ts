import { createDemo } from '@/functions/createDemo';
import { GroundBasic } from './GroundBasic';

export const DemoGroundBasic = createDemo(import.meta.url, GroundBasic, {
  name: 'Ground',
  slug: 'basic',
});
