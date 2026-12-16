import { createDemo } from '@/functions/createDemo';
import { StepperSignup } from './StepperSignup';

export const DemoStepperSignup = createDemo(import.meta.url, StepperSignup, {
  name: 'A membership application',
  slug: 'signup',
});
