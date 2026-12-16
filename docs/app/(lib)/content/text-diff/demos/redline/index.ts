import { createDemo } from '@/functions/createDemo';
import { TextDiffRedline } from './TextDiffRedline';

export const DemoTextDiffRedline = createDemo(import.meta.url, TextDiffRedline, {
  name: 'Redline',
  slug: 'redline',
});
