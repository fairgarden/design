import { createMultipleTypes } from '@/functions/createTypes';
import { AddressField } from '@fairgarden/design/forms/address-field';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  AddressField,
});

export const TypesAddressField = types;
export const TypesAddressFieldAdditional = AdditionalTypes;
