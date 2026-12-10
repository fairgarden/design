import { createEmailDemo } from '@/functions/createEmailDemo';
import { SpecListReceipt } from './SpecListReceipt';

export const DemoEmailSpecListReceipt = createEmailDemo(import.meta.url, SpecListReceipt, {
  name: 'Receipt details',
  slug: 'receipt',
});
