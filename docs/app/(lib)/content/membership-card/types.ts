import { createMultipleTypes } from '@/functions/createTypes';
import { MembershipCard, MembershipCardPhoto, MembershipCardName, MembershipCardFacts, MembershipCardFact, MembershipCardCode } from '@fairgarden/design/content/membership-card';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  MembershipCard,
  MembershipCardPhoto,
  MembershipCardName,
  MembershipCardFacts,
  MembershipCardFact,
  MembershipCardCode,
});

export const TypesMembershipCard = types;
export const TypesMembershipCardAdditional = AdditionalTypes;
