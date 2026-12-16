import { createMultipleTypes } from '@/functions/createTypes';
import {
  NotificationMenu,
  NotificationList,
  NotificationItem,
  NotificationEmpty,
} from '@fairgarden/design/navigation/notification-menu';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  NotificationMenu,
  NotificationList,
  NotificationItem,
  NotificationEmpty,
});

export const TypesNotificationMenu = types;
export const TypesNotificationMenuAdditional = AdditionalTypes;
