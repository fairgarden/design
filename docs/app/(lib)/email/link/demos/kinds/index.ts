import { createEmailDemo } from '@/functions/createEmailDemo';
import { LinkKinds } from './LinkKinds';

export const DemoEmailLinkKinds = createEmailDemo(import.meta.url, LinkKinds, {
  name: 'Kinds',
  slug: 'kinds',
});
