import { createMultipleTypes } from '@/functions/createTypes';
import { Demo, DemoContent, DemoLoading } from '@fairgarden/design/content/demo';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  Demo,
  DemoContent,
  DemoLoading,
});

export const TypesDemo = types;
export const TypesDemoAdditional = AdditionalTypes;
