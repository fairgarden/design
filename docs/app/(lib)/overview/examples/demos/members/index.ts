import { createDemo } from '@/functions/createDemo';
import { MembersPage } from './MembersPage';

export const DemoMembersPage = createDemo(import.meta.url, MembersPage, {
  name: 'A list somebody keeps',
  slug: 'members',
});
