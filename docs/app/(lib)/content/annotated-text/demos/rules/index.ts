import { createDemo } from '@/functions/createDemo';
import { AnnotatedTextRules } from './AnnotatedTextRules';

export const DemoAnnotatedTextRules = createDemo(import.meta.url, AnnotatedTextRules, {
  name: 'Your own paragraphs',
  slug: 'rules',
});
