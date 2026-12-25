import { createDemo } from '@/functions/createDemo';
import { AnnotatedTextBasic } from './AnnotatedTextBasic';

export const DemoAnnotatedTextBasic = createDemo(import.meta.url, AnnotatedTextBasic, {
  name: 'Annotated Text',
  slug: 'basic',
});
