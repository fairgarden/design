import { createDemo } from '@/functions/createDemo';
import { ProfileBasic } from './ProfileBasic';

export const DemoProfileBasic = createDemo(import.meta.url, ProfileBasic, {
  name: 'Profile',
  slug: 'basic',
});
