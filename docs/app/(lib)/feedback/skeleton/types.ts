import { createMultipleTypes } from '@/functions/createTypes';
import {
  Skeleton,
  SkeletonText,
  SkeletonGroup,
} from '@fairgarden/design/feedback/skeleton';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  Skeleton,
  SkeletonText,
  SkeletonGroup,
});

export const TypesSkeleton = types;
export const TypesSkeletonAdditional = AdditionalTypes;
