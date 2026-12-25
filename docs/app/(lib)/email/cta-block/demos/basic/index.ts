import { createEmailDemo } from '@/functions/createEmailDemo';
import { CTABlockBasic } from './CTABlockBasic';

export const DemoEmailCTABlockBasic = createEmailDemo(import.meta.url, CTABlockBasic, {
  name: 'CTA Block',
  slug: 'basic',
});
