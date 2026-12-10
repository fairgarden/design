import { createMultipleTypes } from '@/functions/createTypes';
import { SpecList, SpecListItem } from '@fairgarden/design/email/spec-list';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  SpecList,
  SpecListItem,
});

export const TypesEmailSpecList = types;
export const TypesEmailSpecListAdditional = AdditionalTypes;
