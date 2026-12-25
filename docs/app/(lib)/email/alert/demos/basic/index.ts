import { createEmailDemo } from '@/functions/createEmailDemo';
import { AlertBasic } from './AlertBasic';

export const DemoEmailAlertBasic = createEmailDemo(import.meta.url, AlertBasic, {
  name: 'Alert',
  slug: 'basic',
});
