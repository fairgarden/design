import { createMultipleTypes } from '@/functions/createTypes';
import { Motion, MotionFacts, MotionFact, MotionTally, MotionTallyRow, Ballot } from '@fairgarden/design/content/motion';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  Motion,
  MotionFacts,
  MotionFact,
  MotionTally,
  MotionTallyRow,
  Ballot,
});

export const TypesMotion = types;
export const TypesMotionAdditional = AdditionalTypes;
