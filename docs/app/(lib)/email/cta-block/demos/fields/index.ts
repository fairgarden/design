import { createEmailDemo } from '@/functions/createEmailDemo';
import { CTABlockFields } from './CTABlockFields';

export const DemoEmailCTABlockFields = createEmailDemo(import.meta.url, CTABlockFields, {
  name: 'CTA fields',
  slug: 'fields',
});
