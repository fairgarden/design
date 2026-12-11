import { createEmailDemo } from '@/functions/createEmailDemo';
import { SpecGridEvent } from './SpecGridEvent';

export const DemoEmailSpecGridEvent = createEmailDemo(import.meta.url, SpecGridEvent, {
  name: 'Event details',
  slug: 'event',
});
