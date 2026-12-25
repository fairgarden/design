import { createDemo } from '@/functions/createDemo';
import { AlertBasic } from './AlertBasic';

export const DemoAlertBasic = createDemo(import.meta.url, AlertBasic, {
  name: 'Alert',
  slug: 'basic',
});
