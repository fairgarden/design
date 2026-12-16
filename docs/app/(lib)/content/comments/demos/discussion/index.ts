import { createDemo } from '@/functions/createDemo';
import { CommentsDiscussion } from './CommentsDiscussion';

export const DemoCommentsDiscussion = createDemo(import.meta.url, CommentsDiscussion, {
  name: 'A discussion',
  slug: 'discussion',
});
