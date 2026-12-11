import { createMultipleTypes } from '@/functions/createTypes';
import {
  Profile,
  ProfilePortrait,
  ProfileDetails,
  ProfileName,
  ProfileNameLink,
  ProfileRole,
  ProfileBio,
  ProfileLinks,
  ProfileDate,
  ProfileTeam,
  ProfileMember,
  ProfileTeamPhoto,
} from '@fairgarden/design/email/profile';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  Profile,
  ProfilePortrait,
  ProfileDetails,
  ProfileName,
  ProfileNameLink,
  ProfileRole,
  ProfileBio,
  ProfileLinks,
  ProfileDate,
  ProfileTeam,
  ProfileMember,
  ProfileTeamPhoto,
});

export const TypesEmailProfile = types;
export const TypesEmailProfileAdditional = AdditionalTypes;
