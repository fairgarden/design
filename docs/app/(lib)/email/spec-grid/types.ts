import { createMultipleTypes } from '@/functions/createTypes';
import { SpecGrid, SpecGridItem } from '@fairgarden/design/email/spec-grid';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  SpecGrid,
  SpecGridItem,
});

export const TypesEmailSpecGrid = types;
export const TypesEmailSpecGridAdditional = AdditionalTypes;
