import { createEmailDemo } from '@/functions/createEmailDemo';
import { ProfileTeamDemo } from './ProfileTeamDemo';

export const DemoEmailProfileTeam = createEmailDemo(import.meta.url, ProfileTeamDemo, {
  name: 'Bylines and the team',
  slug: 'team',
});
