import { createDemo } from '@/functions/createDemo';
import { CommentsBasic } from './CommentsBasic';

export const DemoCommentsBasic = createDemo(import.meta.url, CommentsBasic, {
  name: 'Comments',
  slug: 'basic',
});
