import { createEmailDemo } from '@/functions/createEmailDemo';
import { LockupGrounds } from './LockupGrounds';

export const DemoEmailLockupGrounds = createEmailDemo(import.meta.url, LockupGrounds, {
  name: 'Marks and grounds',
  slug: 'grounds',
});
