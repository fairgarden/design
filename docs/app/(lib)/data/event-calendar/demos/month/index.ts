import { createDemo } from '@/functions/createDemo';
import { EventCalendarMonth } from './EventCalendarMonth';

export const DemoEventCalendarMonth = createDemo(import.meta.url, EventCalendarMonth, {
  name: 'A month',
  slug: 'month',
});
