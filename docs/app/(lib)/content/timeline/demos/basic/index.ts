import { createDemo } from '@/functions/createDemo';
import { TimelineBasic } from './TimelineBasic';

export const DemoTimelineBasic = createDemo(import.meta.url, TimelineBasic, {
  name: 'Timeline',
  slug: 'basic',
});
