import * as React from 'react'

/**
 * `useLayoutEffect` in the browser, `useEffect` on the server: for work
 * that must land before the browser paints or restyles (moving focus off
 * an element a commit just hid, measuring before a frame shows).
 */
export const useIsoLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect
