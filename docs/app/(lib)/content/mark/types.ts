import { createMultipleTypes } from '@/functions/createTypes';
import { Mark, MarkedText, splitMarks } from '@fairgarden/design/content/mark';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  Mark,
  MarkedText,
  splitMarks,
});

export const TypesMark = types;
export const TypesMarkAdditional = AdditionalTypes;
