import { createDemo } from '@/functions/createDemo';
import { AccountMenuBasic } from './AccountMenuBasic';

export const DemoAccountMenuBasic = createDemo(import.meta.url, AccountMenuBasic, {
  name: 'Account Menu',
  slug: 'basic',
});
