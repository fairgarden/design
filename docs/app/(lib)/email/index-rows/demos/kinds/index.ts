import { createEmailDemo } from '@/functions/createEmailDemo';
import { IndexRowsKinds } from './IndexRowsKinds';

export const DemoEmailIndexRowsKinds = createEmailDemo(import.meta.url, IndexRowsKinds, {
  name: 'Ranked, related and article',
  slug: 'kinds',
});
