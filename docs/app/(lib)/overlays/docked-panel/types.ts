import { createMultipleTypes } from '@/functions/createTypes';
import { DockedPanel } from '@fairgarden/design/overlays/docked-panel';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  DockedPanel,
});

export const TypesDockedPanel = types;
export const TypesDockedPanelAdditional = AdditionalTypes;
