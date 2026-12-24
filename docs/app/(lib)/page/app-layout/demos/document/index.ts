import { createDemo } from '@/functions/createDemo';
import { AppLayoutDocument } from './AppLayoutDocument';

export const DemoAppLayoutDocument = createDemo(import.meta.url, AppLayoutDocument, {
  name: 'A document',
  slug: 'document',
});
