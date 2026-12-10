import { createEmailDemo } from '@/functions/createEmailDemo';
import { TableSchedule } from './TableSchedule';

export const DemoEmailTableSchedule = createEmailDemo(import.meta.url, TableSchedule, {
  name: 'Schedule as records',
  slug: 'schedule',
});
