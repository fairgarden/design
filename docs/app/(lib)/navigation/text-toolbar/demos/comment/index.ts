import { createDemo } from '@/functions/createDemo';
import { TextToolbarComment } from './TextToolbarComment';

export const DemoTextToolbarComment = createDemo(import.meta.url, TextToolbarComment, {
  name: 'One thing to do',
  slug: 'comment',
});
