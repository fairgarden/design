import { createMultipleTypes } from '@/functions/createTypes';
import { TextDiff, diffText } from '@fairgarden/design/content/text-diff';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  TextDiff,
  diffText,
});

export const TypesTextDiff = types;
export const TypesTextDiffAdditional = AdditionalTypes;
