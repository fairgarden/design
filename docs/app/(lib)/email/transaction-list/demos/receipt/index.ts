import { createEmailDemo } from '@/functions/createEmailDemo';
import { TransactionListReceipt } from './TransactionListReceipt';

export const DemoEmailTransactionListReceipt = createEmailDemo(import.meta.url, TransactionListReceipt, {
  name: 'A gift receipt',
  slug: 'receipt',
});
