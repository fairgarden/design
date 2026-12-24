import { createDemo } from '@/functions/createDemo';
import { AnnotatedTextAmendment } from './AnnotatedTextAmendment';

export const DemoAnnotatedTextAmendment = createDemo(import.meta.url, AnnotatedTextAmendment, {
  name: 'Commenting on an amendment',
  slug: 'amendment',
});
