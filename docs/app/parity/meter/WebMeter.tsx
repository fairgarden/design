'use client'

import * as React from 'react'
import { Meter, type MeterProps } from '@fairgarden/design/feedback/meter'

/** The web Meter for the parity page, which can't pass a function to it: `of` appends the goal to the formatted value. */
export function WebMeter({ of, ...props }: Omit<MeterProps, 'formatValue'> & { of?: string }) {
  return <Meter {...props} formatValue={of ? (formatted) => `${formatted} of ${of}` : undefined} />
}
