import { createMultipleTypes } from '@/functions/createTypes';
import { DemoContent, DemoFrame, DemoLoading } from '@fairgarden/design/content/demo';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  DemoFrame,
  DemoContent,
  DemoLoading,
});

export const TypesDemo = types;
export const TypesDemoAdditional = AdditionalTypes;
