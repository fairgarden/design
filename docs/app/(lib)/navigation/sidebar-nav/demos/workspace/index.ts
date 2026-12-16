import { createDemo } from '@/functions/createDemo';
import { SidebarNavApp } from './SidebarNavApp';

export const DemoSidebarNavApp = createDemo(import.meta.url, SidebarNavApp, {
  name: 'An app',
  slug: 'workspace',
});
