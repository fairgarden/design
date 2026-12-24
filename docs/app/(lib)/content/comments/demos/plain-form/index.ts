import { createDemo } from '@/functions/createDemo';
import { CommentsPlainForm } from './CommentsPlainForm';

export const DemoCommentsPlainForm = createDemo(import.meta.url, CommentsPlainForm, {
  name: 'An ordinary form',
  slug: 'plain-form',
});
