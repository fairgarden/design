import { createMultipleTypes } from '@/functions/createTypes';
import {
  TypesTable,
  TypesTableWordsProvider,
  TypePre,
} from '@fairgarden/design/content/types-table';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  TypesTable,
  TypesTableWordsProvider,
  TypePre,
});

export const TypesTypesTable = types;
export const TypesTypesTableAdditional = AdditionalTypes;
