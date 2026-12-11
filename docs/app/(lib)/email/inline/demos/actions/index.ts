import { createEmailDemo } from '@/functions/createEmailDemo';
import { InlineActions } from './InlineActions';

export const DemoEmailInlineActions = createEmailDemo(import.meta.url, InlineActions, {
  name: 'A row of actions',
  slug: 'actions',
});
