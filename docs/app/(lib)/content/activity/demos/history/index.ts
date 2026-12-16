import { createDemo } from '@/functions/createDemo';
import { ActivityFeedHistory } from './ActivityFeedHistory';

export const DemoActivityFeedHistory = createDemo(import.meta.url, ActivityFeedHistory, {
  name: 'History',
  slug: 'history',
});
