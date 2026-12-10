import { createEmailDemo } from '@/functions/createEmailDemo';
import { AlertAction } from './AlertAction';

export const DemoEmailAlertAction = createEmailDemo(import.meta.url, AlertAction, {
  name: 'With an action',
  slug: 'action',
});
