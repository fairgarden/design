import { createEmailDemo } from '@/functions/createEmailDemo';
import { QuoteBasic } from './QuoteBasic';

export const DemoEmailQuoteBasic = createEmailDemo(import.meta.url, QuoteBasic, {
  name: 'Quote',
  slug: 'basic',
});
