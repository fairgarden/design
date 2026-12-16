import { createMultipleTypes } from '@/functions/createTypes';
import { Stepper, StepperStep } from '@fairgarden/design/navigation/stepper';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  Stepper,
  StepperStep,
});

export const TypesStepper = types;
export const TypesStepperAdditional = AdditionalTypes;
