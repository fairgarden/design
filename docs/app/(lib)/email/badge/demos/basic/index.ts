import { createEmailDemo } from '@/functions/createEmailDemo';
import { BadgeBasic } from './BadgeBasic';

export const DemoEmailBadgeBasic = createEmailDemo(import.meta.url, BadgeBasic, {
  name: 'Badge',
  slug: 'basic',
});
