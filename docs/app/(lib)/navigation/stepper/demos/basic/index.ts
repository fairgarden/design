import { createDemo } from '@/functions/createDemo';
import { StepperBasic } from './StepperBasic';

export const DemoStepperBasic = createDemo(import.meta.url, StepperBasic, {
  name: 'Stepper',
  slug: 'basic',
});
