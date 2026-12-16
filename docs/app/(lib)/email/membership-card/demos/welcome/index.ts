import { createEmailDemo } from '@/functions/createEmailDemo';
import { MembershipCardWelcome } from './MembershipCardWelcome';

export const DemoEmailMembershipCardWelcome = createEmailDemo(import.meta.url, MembershipCardWelcome, {
  name: 'A welcome',
  slug: 'welcome',
});
