import { createEmailDemo } from '@/functions/createEmailDemo';
import { IndexRowsEvents } from './IndexRowsEvents';

export const DemoEmailIndexRowsEvents = createEmailDemo(import.meta.url, IndexRowsEvents, {
  name: 'Coming up',
  slug: 'events',
});
