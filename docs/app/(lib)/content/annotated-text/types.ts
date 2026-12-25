import { createMultipleTypes } from '@/functions/createTypes';
import {
  AnnotatedText,
  bringMarginNote,
  domRanges,
  MarginNote,
  MarginNotes,
  MarginNotesToggle,
  selectedRange,
  textAside,
  textParagraph,
  textSource,
  useTextRange,
} from '@fairgarden/design/content/annotated-text';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  AnnotatedText,
  MarginNotes,
  MarginNote,
  MarginNotesToggle,
  bringMarginNote,
  useTextRange,
  textSource,
  textParagraph,
  textAside,
  selectedRange,
  domRanges,
});

export const TypesAnnotatedText = types;
export const TypesAnnotatedTextAdditional = AdditionalTypes;
