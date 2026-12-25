import { createDemo } from '@/functions/createDemo';
import { NotificationMenuBasic } from './NotificationMenuBasic';

export const DemoNotificationMenuBasic = createDemo(import.meta.url, NotificationMenuBasic, {
  name: 'Notification Menu',
  slug: 'basic',
});
