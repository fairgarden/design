import { createDemo } from '@/functions/createDemo';
import { TextDiffCommented } from './TextDiffCommented';

export const DemoTextDiffCommented = createDemo(import.meta.url, TextDiffCommented, {
  name: 'Commented on',
  slug: 'commented',
});
