import { createDemo } from '@/functions/createDemo';
import { MarkComments } from './MarkComments';

export const DemoMarkComments = createDemo(import.meta.url, MarkComments, {
  name: 'What people commented on',
  slug: 'comments',
});
