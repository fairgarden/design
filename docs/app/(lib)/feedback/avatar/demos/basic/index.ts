import { createDemo } from '@/functions/createDemo';
import { AvatarBasic } from './AvatarBasic';

export const DemoAvatarBasic = createDemo(import.meta.url, AvatarBasic, {
  name: 'Avatar',
  slug: 'basic',
});
