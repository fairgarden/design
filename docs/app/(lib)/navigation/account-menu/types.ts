import { createMultipleTypes } from '@/functions/createTypes';
import {
  AccountMenu,
  AccountMenuLinks,
  AccountMenuLink,
  AccountMenuAction,
  AccountMenuPreferences,
  AccountMenuPreference,
} from '@fairgarden/design/navigation/account-menu';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  AccountMenu,
  AccountMenuLinks,
  AccountMenuLink,
  AccountMenuAction,
  AccountMenuPreferences,
  AccountMenuPreference,
});

export const TypesAccountMenu = types;
export const TypesAccountMenuAdditional = AdditionalTypes;
