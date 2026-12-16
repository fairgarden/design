import { createMultipleTypes } from '@/functions/createTypes';
import {
  MembershipCard,
  MembershipCardPhoto,
  MembershipCardName,
  MembershipCardFacts,
  MembershipCardFact,
  MembershipCardCode,
  MembershipCardSides,
  MembershipCardBack,
  MembershipCardLink,
} from '@fairgarden/design/email/membership-card';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  MembershipCard,
  MembershipCardPhoto,
  MembershipCardName,
  MembershipCardFacts,
  MembershipCardFact,
  MembershipCardCode,
  MembershipCardSides,
  MembershipCardBack,
  MembershipCardLink,
});

export const TypesEmailMembershipCard = types;
export const TypesEmailMembershipCardAdditional = AdditionalTypes;
