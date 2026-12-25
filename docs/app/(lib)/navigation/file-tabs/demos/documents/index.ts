import { createDemo } from '@/functions/createDemo';
import { FileTabsDocuments } from './FileTabsDocuments';

export const DemoFileTabsDocuments = createDemo(import.meta.url, FileTabsDocuments, {
  name: 'Documents',
  slug: 'documents',
});
