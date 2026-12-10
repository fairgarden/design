import { createMultipleTypes } from '@/functions/createTypes';
import { StatBlock, Stat } from '@fairgarden/design/email/stat';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  StatBlock,
  Stat,
});

export const TypesEmailStat = types;
export const TypesEmailStatAdditional = AdditionalTypes;
