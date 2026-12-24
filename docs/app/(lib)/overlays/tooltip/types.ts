import { createMultipleTypes } from '@/functions/createTypes';
import {
  createTooltipHandle,
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
  TooltipPopup,
} from '@fairgarden/design/overlays/tooltip';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipPopup,
  createTooltipHandle,
});

export const TypesTooltip = types;
export const TypesTooltipAdditional = AdditionalTypes;
