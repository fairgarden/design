'use client'

import { Stepper, StepperStep } from '@fairgarden/design/navigation/stepper'

export function StepperBasic() {
  return (
    <Stepper
      label="Application steps"
      current={1}
      positionLabel={(step, count) => `Step ${step} of ${count}`}
      doneLabel="Done:"
    >
      <StepperStep label="About you" />
      <StepperStep label="Contact details" />
      <StepperStep label="Review" />
    </Stepper>
  )
}
