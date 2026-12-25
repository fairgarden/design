import { createEmailDemo } from '@/functions/createEmailDemo';
import { ProfileBasic } from './ProfileBasic';

export const DemoEmailProfileBasic = createEmailDemo(import.meta.url, ProfileBasic, {
  name: 'Profile',
  slug: 'basic',
});
