import { createEmailDemo } from '@/functions/createEmailDemo';
import { CTABlockKinds } from './CTABlockKinds';

export const DemoEmailCTABlockKinds = createEmailDemo(import.meta.url, CTABlockKinds, {
  name: 'Kinds',
  slug: 'kinds',
});
