import { createDemo } from '@/functions/createDemo';
import { DialogBasic } from './DialogBasic';

export const DemoDialogBasic = createDemo(import.meta.url, DialogBasic, {
  name: 'Dialog',
  slug: 'basic',
});
