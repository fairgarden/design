import { createEmailDemo } from '@/functions/createEmailDemo';
import { ButtonVariants } from './ButtonVariants';

export const DemoEmailButtonVariants = createEmailDemo(import.meta.url, ButtonVariants, {
  name: 'Variants and sizes',
  slug: 'variants',
});
