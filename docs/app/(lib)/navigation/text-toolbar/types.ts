import { createMultipleTypes } from '@/functions/createTypes';
import { TextToolbar, TextToolbarButton } from '@fairgarden/design/navigation/text-toolbar';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  TextToolbar,
  TextToolbarButton,
});

export const TypesTextToolbar = types;
export const TypesTextToolbarAdditional = AdditionalTypes;
