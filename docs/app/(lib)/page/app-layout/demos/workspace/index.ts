import { createDemo } from '@/functions/createDemo';
import { AppLayoutWorkspace } from './AppLayoutWorkspace';

export const DemoAppLayoutWorkspace = createDemo(import.meta.url, AppLayoutWorkspace, {
  name: 'A page of an app',
  slug: 'workspace',
});
