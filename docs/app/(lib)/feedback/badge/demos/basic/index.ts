import { createDemo } from '@/functions/createDemo';
import { BadgeBasic } from './BadgeBasic';

export const DemoBadgeBasic = createDemo(import.meta.url, BadgeBasic, {
  name: 'Badge',
  slug: 'basic',
});
