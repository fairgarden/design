import { createMultipleTypes } from '@/functions/createTypes';
import {
  IndexRow,
  IndexRowCount,
  IndexRowDek,
  IndexRowMeta,
  IndexRows,
  IndexRowsFooter,
  IndexRowsHeader,
  IndexRowsList,
  IndexRowTitle,
  IndexRowTitleLink,
} from '@fairgarden/design/email/index-rows';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  IndexRows,
  IndexRowsHeader,
  IndexRowsList,
  IndexRowsFooter,
  IndexRow,
  IndexRowTitle,
  IndexRowTitleLink,
  IndexRowCount,
  IndexRowMeta,
  IndexRowDek,
});

export const TypesEmailIndexRows = types;
export const TypesEmailIndexRowsAdditional = AdditionalTypes;
