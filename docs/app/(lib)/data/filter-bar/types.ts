import { createMultipleTypes } from '@/functions/createTypes';
import { FilterBar, SelectionBar } from '@fairgarden/design/data/filter-bar';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  FilterBar,
  SelectionBar,
});

export const TypesFilterBar = types;
export const TypesFilterBarAdditional = AdditionalTypes;
