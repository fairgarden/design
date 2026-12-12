'use client'

import React, {
  createContext,
  FunctionComponent,
  PropsWithChildren,
  useContext,
  useMemo,
} from 'react'
import { DirectionProvider } from '@base-ui/react/direction-provider'

import { getDirection, type Direction } from './direction'

export { getDirection, type Direction }

export interface LocaleValue {
  locale: string
  direction: Direction
}

const defaultLocale: LocaleValue = { locale: 'en-US', direction: 'ltr' }
const LocaleContext = createContext<LocaleValue>(defaultLocale)
LocaleContext.displayName = 'LocaleContext'

/** The current locale and its writing direction. */
export function useLocale(): LocaleValue {
  return useContext(LocaleContext)
}

/**
 * Provides the locale (and its direction) to the design system and Base UI.
 * Place it once in the app shell, inside `<html lang={locale}>`.
 */
export const ClientProvider: FunctionComponent<
  PropsWithChildren<{ locale: string }>
> = ({ children, locale }) => {
  const value = useMemo<LocaleValue>(
    () => ({ locale, direction: getDirection(locale) }),
    [locale]
  )
  return (
    <LocaleContext.Provider value={value}>
      <DirectionProvider direction={value.direction}>{children}</DirectionProvider>
    </LocaleContext.Provider>
  )
}
