import { createMultipleTypes } from '@/functions/createTypes';
import {
  CodeBlock,
  CodeBlockLoading,
  CodeBlockWordsProvider,
} from '@fairgarden/design/content/code-block';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  CodeBlock,
  CodeBlockLoading,
  CodeBlockWordsProvider,
});

export const TypesCodeBlock = types;
export const TypesCodeBlockAdditional = AdditionalTypes;
