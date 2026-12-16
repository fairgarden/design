import { createDemo } from '@/functions/createDemo';
import { MembershipCardCard } from './MembershipCardCard';

export const DemoMembershipCardCard = createDemo(import.meta.url, MembershipCardCard, {
  name: 'A card',
  slug: 'card',
});
