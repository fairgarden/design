import { createMultipleTypes } from '@/functions/createTypes';
import {
  Motion,
  MotionFacts,
  MotionFact,
  MotionTally,
  MotionTallyRow,
} from '@fairgarden/design/email/motion';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  Motion,
  MotionFacts,
  MotionFact,
  MotionTally,
  MotionTallyRow,
});

export const TypesEmailMotion = types;
export const TypesEmailMotionAdditional = AdditionalTypes;
