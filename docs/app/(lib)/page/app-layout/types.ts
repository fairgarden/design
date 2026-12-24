import { createMultipleTypes } from '@/functions/createTypes';
import { AppLayout, AppLayoutDrawer } from '@fairgarden/design/page/app-layout';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  AppLayout,
  AppLayoutDrawer,
});

export const TypesAppLayout = types;
export const TypesAppLayoutAdditional = AdditionalTypes;
