import { createMultipleTypes } from '@/functions/createTypes';
import { Tree, TreeItem } from '@fairgarden/design/navigation/tree';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  Tree,
  TreeItem,
});

export const TypesTree = types;
export const TypesTreeAdditional = AdditionalTypes;
