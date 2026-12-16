import { createMultipleTypes } from '@/functions/createTypes';
import { ActivityFeed, ActivityItem } from '@fairgarden/design/content/activity';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  ActivityFeed,
  ActivityItem,
});

export const TypesActivityFeed = types;
export const TypesActivityFeedAdditional = AdditionalTypes;
