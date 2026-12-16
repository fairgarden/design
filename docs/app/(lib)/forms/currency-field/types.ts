import { createMultipleTypes } from '@/functions/createTypes';
import { CurrencyField, AmountPicker } from '@fairgarden/design/forms/currency-field';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  CurrencyField,
  AmountPicker,
});

export const TypesCurrencyField = types;
export const TypesCurrencyFieldAdditional = AdditionalTypes;
