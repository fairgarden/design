import { createEmailDemo } from '@/functions/createEmailDemo';
import { LinkBasic } from './LinkBasic';

export const DemoEmailLinkBasic = createEmailDemo(import.meta.url, LinkBasic, {
  name: 'Link',
  slug: 'basic',
});
