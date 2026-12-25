import { createDemo } from '@/functions/createDemo';
import { QuoteBasic } from './QuoteBasic';

export const DemoQuoteBasic = createDemo(import.meta.url, QuoteBasic, {
  name: 'Quote',
  slug: 'basic',
});
