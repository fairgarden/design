import { createMultipleTypes } from '@/functions/createTypes';
import { RecordHeader, RecordHeaderFact } from '@fairgarden/design/page/record-header';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  RecordHeader,
  RecordHeaderFact,
});

export const TypesRecordHeader = types;
export const TypesRecordHeaderAdditional = AdditionalTypes;
