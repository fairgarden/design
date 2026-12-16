import { createDemo } from '@/functions/createDemo';
import { RecordHeaderMember } from './RecordHeaderMember';

export const DemoRecordHeaderMember = createDemo(import.meta.url, RecordHeaderMember, {
  name: 'A member',
  slug: 'member',
});
