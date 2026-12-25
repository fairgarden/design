import { createDemo } from '@/functions/createDemo';
import { ToastBasic } from './ToastBasic';

export const DemoToastBasic = createDemo(import.meta.url, ToastBasic, {
  name: 'Toast',
  slug: 'basic',
});
