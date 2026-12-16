import { createEmailDemo } from '@/functions/createEmailDemo';
import { TextDiffAmendment } from './TextDiffAmendment';

export const DemoEmailTextDiffAmendment = createEmailDemo(import.meta.url, TextDiffAmendment, {
  name: 'A proposed amendment',
  slug: 'amendment',
});
