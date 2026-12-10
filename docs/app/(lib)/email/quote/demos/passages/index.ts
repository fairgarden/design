import { createEmailDemo } from '@/functions/createEmailDemo';
import { QuotePassages } from './QuotePassages';

export const DemoEmailQuotePassages = createEmailDemo(import.meta.url, QuotePassages, {
  name: 'Pull quotes, blockquotes and epigraphs',
  slug: 'passages',
});
