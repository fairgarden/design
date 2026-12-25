import { createEmailDemo } from '@/functions/createEmailDemo';
import { FooterBasic } from './FooterBasic';

export const DemoEmailFooterBasic = createEmailDemo(import.meta.url, FooterBasic, {
  name: 'Footer',
  slug: 'basic',
});
