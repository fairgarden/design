import { createMultipleTypes } from '@/functions/createTypes';
import { EditableTable, EditableCell } from '@fairgarden/design/data/editable-table';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  EditableTable,
  EditableCell,
});

export const TypesEditableTable = types;
export const TypesEditableTableAdditional = AdditionalTypes;
