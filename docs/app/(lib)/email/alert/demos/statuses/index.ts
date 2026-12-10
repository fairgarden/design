import { createEmailDemo } from '@/functions/createEmailDemo';
import { AlertStatuses } from './AlertStatuses';

export const DemoEmailAlertStatuses = createEmailDemo(import.meta.url, AlertStatuses, {
  name: 'Statuses',
  slug: 'statuses',
});
