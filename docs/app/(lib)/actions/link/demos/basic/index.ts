import { createDemo } from '@/functions/createDemo';
import { LinkBasic } from './LinkBasic';

export const DemoLinkBasic = createDemo(import.meta.url, LinkBasic, {
  name: 'Link',
  slug: 'basic',
});
