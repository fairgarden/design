import { createEmailDemo } from '@/functions/createEmailDemo';
import { ProfileSignOff } from './ProfileSignOff';

export const DemoEmailProfileSignOff = createEmailDemo(import.meta.url, ProfileSignOff, {
  name: 'Sign-off and contact',
  slug: 'sign-off',
});
