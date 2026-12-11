import { createEmailDemo } from '@/functions/createEmailDemo';
import { SeparatorVariants } from './SeparatorVariants';

export const DemoEmailSeparatorVariants = createEmailDemo(import.meta.url, SeparatorVariants, {
  name: 'Variants',
  slug: 'variants',
});
