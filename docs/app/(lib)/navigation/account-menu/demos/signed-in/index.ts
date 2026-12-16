import { createDemo } from '@/functions/createDemo';
import { AccountMenuSignedIn } from './AccountMenuSignedIn';

export const DemoAccountMenuSignedIn = createDemo(import.meta.url, AccountMenuSignedIn, {
  name: 'Signed in',
  slug: 'signed-in',
});
