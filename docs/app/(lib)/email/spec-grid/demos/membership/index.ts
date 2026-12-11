import { createEmailDemo } from '@/functions/createEmailDemo';
import { SpecGridMembership } from './SpecGridMembership';

export const DemoEmailSpecGridMembership = createEmailDemo(import.meta.url, SpecGridMembership, {
  name: 'On a field',
  slug: 'membership',
});
