import { createDemo } from '@/functions/createDemo';
import { NotificationMenuInbox } from './NotificationMenuInbox';

export const DemoNotificationMenuInbox = createDemo(import.meta.url, NotificationMenuInbox, {
  name: 'Inbox',
  slug: 'inbox',
});
