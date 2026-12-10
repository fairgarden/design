import { createEmailDemo } from '@/functions/createEmailDemo';
import { FooterGuide } from './FooterGuide';

export const DemoEmailFooterGuide = createEmailDemo(import.meta.url, FooterGuide, {
  name: 'Field guide footer',
  slug: 'guide',
});
