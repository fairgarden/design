import { createDemo } from '@/functions/createDemo';
import { TreeDocuments } from './TreeDocuments';

export const DemoTreeDocuments = createDemo(import.meta.url, TreeDocuments, {
  name: 'Documents',
  slug: 'documents',
});
