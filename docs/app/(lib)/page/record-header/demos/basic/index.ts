import { createDemo } from '@/functions/createDemo';
import { RecordHeaderBasic } from './RecordHeaderBasic';

export const DemoRecordHeaderBasic = createDemo(import.meta.url, RecordHeaderBasic, {
  name: 'Record Header',
  slug: 'basic',
});
