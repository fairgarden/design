import { createMultipleTypes } from '@/functions/createTypes';
import { SortableList } from '@fairgarden/design/data/sortable-list';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  SortableList,
});

export const TypesSortableList = types;
export const TypesSortableListAdditional = AdditionalTypes;
