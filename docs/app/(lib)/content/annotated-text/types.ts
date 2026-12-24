import { createMultipleTypes } from '@/functions/createTypes';
import {
  AnnotatedText,
  domRanges,
  selectedRange,
  textAside,
  textParagraph,
  textSource,
  useTextRange,
} from '@fairgarden/design/content/annotated-text';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  AnnotatedText,
  useTextRange,
  textSource,
  textParagraph,
  textAside,
  selectedRange,
  domRanges,
});

export const TypesAnnotatedText = types;
export const TypesAnnotatedTextAdditional = AdditionalTypes;
