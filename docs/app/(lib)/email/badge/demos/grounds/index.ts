import { createEmailDemo } from '@/functions/createEmailDemo';
import { BadgeGrounds } from './BadgeGrounds';

export const DemoEmailBadgeGrounds = createEmailDemo(import.meta.url, BadgeGrounds, {
  name: 'On grounds',
  slug: 'grounds',
});
