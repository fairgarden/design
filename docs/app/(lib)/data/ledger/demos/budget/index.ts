import { createDemo } from '@/functions/createDemo';
import { LedgerBudget } from './LedgerBudget';

export const DemoLedgerBudget = createDemo(import.meta.url, LedgerBudget, {
  name: 'A budget',
  slug: 'budget',
});
