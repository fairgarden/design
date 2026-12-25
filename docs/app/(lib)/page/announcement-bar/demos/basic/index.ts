import { createDemo } from '@/functions/createDemo';
import { AnnouncementBarBasic } from './AnnouncementBarBasic';

export const DemoAnnouncementBarBasic = createDemo(import.meta.url, AnnouncementBarBasic, {
  name: 'Announcement Bar',
  slug: 'basic',
});
