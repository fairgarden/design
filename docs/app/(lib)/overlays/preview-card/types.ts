import { createMultipleTypes } from '@/functions/createTypes';
import {
  createPreviewCardHandle,
  PreviewCard,
  PreviewCardTrigger,
  PreviewCardPopup,
  PreviewCardArrow,
  PreviewCardThumb,
  PreviewCardTitle,
  PreviewCardDescription,
  PreviewCardDomain,
} from '@fairgarden/design/overlays/preview-card';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  PreviewCard,
  PreviewCardTrigger,
  PreviewCardPopup,
  PreviewCardArrow,
  PreviewCardThumb,
  PreviewCardTitle,
  PreviewCardDescription,
  PreviewCardDomain,
  createPreviewCardHandle,
});

export const TypesPreviewCard = types;
export const TypesPreviewCardAdditional = AdditionalTypes;
