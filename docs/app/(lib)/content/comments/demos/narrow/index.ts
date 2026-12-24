import { createDemo } from '@/functions/createDemo';
import { CommentsNarrow } from './CommentsNarrow';

export const DemoCommentsNarrow = createDemo(import.meta.url, CommentsNarrow, {
  name: 'In a narrow panel',
  slug: 'narrow',
});
