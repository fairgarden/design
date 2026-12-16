import { createDemo } from '@/functions/createDemo';
import { TextDiffFolds } from './TextDiffFolds';

export const DemoTextDiffFolds = createDemo(import.meta.url, TextDiffFolds, {
  name: 'Folded sections',
  slug: 'folds',
});
