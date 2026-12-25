import { createEmailDemo } from '@/functions/createEmailDemo';
import { GroundBasic } from './GroundBasic';

export const DemoEmailGroundBasic = createEmailDemo(import.meta.url, GroundBasic, {
  name: 'Ground',
  slug: 'basic',
});
