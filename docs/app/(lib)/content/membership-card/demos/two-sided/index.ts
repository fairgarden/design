import { createDemo } from '@/functions/createDemo';
import { MembershipCardTwoSided } from './MembershipCardTwoSided';

export const DemoMembershipCardTwoSided = createDemo(import.meta.url, MembershipCardTwoSided, {
  name: 'Two-sided',
  slug: 'two-sided',
});
