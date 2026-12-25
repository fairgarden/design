import { createDemo } from '@/functions/createDemo';
import { DockedPanelBasic } from './DockedPanelBasic';

export const DemoDockedPanelBasic = createDemo(import.meta.url, DockedPanelBasic, {
  name: 'Docked Panel',
  slug: 'basic',
});
