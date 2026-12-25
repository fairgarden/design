import { createDemo } from '@/functions/createDemo';
import { DocsLayoutBasic } from './DocsLayoutBasic';

export const DemoDocsLayoutBasic = createDemo(import.meta.url, DocsLayoutBasic, {
  name: 'Docs Layout',
  slug: 'basic',
});
