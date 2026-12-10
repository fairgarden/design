import { createMultipleTypes } from '@/functions/createTypes';
import { Footer, FooterBlock } from '@fairgarden/design/email/footer';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  Footer,
  FooterBlock,
});

export const TypesEmailFooter = types;
export const TypesEmailFooterAdditional = AdditionalTypes;
