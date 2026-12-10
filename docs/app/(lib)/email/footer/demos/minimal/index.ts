import { createEmailDemo } from '@/functions/createEmailDemo';
import { FooterMinimal } from './FooterMinimal';

export const DemoEmailFooterMinimal = createEmailDemo(import.meta.url, FooterMinimal, {
  name: 'Minimal footer',
  slug: 'minimal',
});
