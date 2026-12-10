import { createMultipleTypes } from '@/functions/createTypes';
import {
  Quote,
  QuoteText,
  QuoteAttribution,
  QuoteName,
  QuoteRole,
  QuotePortrait,
  QuoteSource,
} from '@fairgarden/design/email/quote';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  Quote,
  QuoteText,
  QuoteAttribution,
  QuoteName,
  QuoteRole,
  QuotePortrait,
  QuoteSource,
});

export const TypesEmailQuote = types;
export const TypesEmailQuoteAdditional = AdditionalTypes;
