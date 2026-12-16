import { createDemo } from '@/functions/createDemo';
import { TextDiffSplit } from './TextDiffSplit';

export const DemoTextDiffSplit = createDemo(import.meta.url, TextDiffSplit, {
  name: 'Side by side',
  slug: 'split',
});
