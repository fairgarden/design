import { createDemo } from '@/functions/createDemo';
import { FilterBarMembers } from './FilterBarMembers';

export const DemoFilterBarMembers = createDemo(import.meta.url, FilterBarMembers, {
  name: 'Members',
  slug: 'members',
});
