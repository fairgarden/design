import { createEmailDemo } from '@/functions/createEmailDemo';
import { ListKinds } from './ListKinds';

export const DemoEmailListKinds = createEmailDemo(import.meta.url, ListKinds, {
  name: 'Bullets and numbers',
  slug: 'kinds',
});
