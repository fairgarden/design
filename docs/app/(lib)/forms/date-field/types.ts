import { createMultipleTypes } from '@/functions/createTypes';
import { DateField, DateRangeField, TimeField, Calendar } from '@fairgarden/design/forms/date-field';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  DateField,
  DateRangeField,
  TimeField,
  Calendar,
});

export const TypesDateField = types;
export const TypesDateFieldAdditional = AdditionalTypes;
