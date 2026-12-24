import { createMultipleTypes } from '@/functions/createTypes';
import { TextDiff, diffText, rowText } from '@fairgarden/design/content/text-diff';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  TextDiff,
  diffText,
  rowText,
});

export const TypesTextDiff = types;
export const TypesTextDiffAdditional = AdditionalTypes;
