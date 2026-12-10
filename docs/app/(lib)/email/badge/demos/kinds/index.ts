import { createEmailDemo } from '@/functions/createEmailDemo';
import { BadgeKinds } from './BadgeKinds';

export const DemoEmailBadgeKinds = createEmailDemo(import.meta.url, BadgeKinds, {
  name: 'Kinds',
  slug: 'kinds',
});
