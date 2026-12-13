/*
 * A locale as `Intl` reads it, and its writing direction. No React here, so
 * the email components can use them on any server; ClientProvider re-exports
 * the direction.
 */

/** The locale of a tree without a provider, and of one whose locale can't be read. */
export const DEFAULT_LOCALE = 'en-US'

/**
 * A locale as the BCP 47 tag `Intl` takes: `en_US`, as many servers and files
 * write it, is `en-US`. One `Intl` can't read is the default, so a bad tag in
 * a URL doesn't throw in the first component that formats a number.
 */
export function localeTag(locale: string): string {
  try {
    return Intl.getCanonicalLocales(locale.replaceAll('_', '-'))[0] ?? DEFAULT_LOCALE
  } catch {
    return DEFAULT_LOCALE
  }
}

export type Direction = 'ltr' | 'rtl'

// Languages written right to left, for runtimes without Intl.Locale text info.
const RTL_LANGUAGES = new Set([
  'ar',
  'arc',
  'ckb',
  'dv',
  'fa',
  'he',
  'iw',
  'ks',
  'ku',
  'ps',
  'sd',
  'ug',
  'ur',
  'yi',
])
const RTL_SCRIPTS = new Set(['Arab', 'Hebr', 'Syrc', 'Thaa', 'Nkoo', 'Adlm'])

type LocaleWithTextInfo = Intl.Locale & {
  getTextInfo?: () => { direction?: string }
  textInfo?: { direction?: string }
}

/** The writing direction of a locale, written `pa-Arab-PK` or `pa_Arab_PK`. */
export function getDirection(locale: string): Direction {
  try {
    const intlLocale = new Intl.Locale(locale.replaceAll('_', '-')) as LocaleWithTextInfo
    const info = intlLocale.getTextInfo?.() ?? intlLocale.textInfo
    if (info?.direction) return info.direction === 'rtl' ? 'rtl' : 'ltr'
    const script = intlLocale.maximize().script
    if (script) return RTL_SCRIPTS.has(script) ? 'rtl' : 'ltr'
    return RTL_LANGUAGES.has(intlLocale.language) ? 'rtl' : 'ltr'
  } catch {
    const language = locale.split(/[-_]/)[0]?.toLowerCase() ?? ''
    return RTL_LANGUAGES.has(language) ? 'rtl' : 'ltr'
  }
}

/** The script a locale is written in, as ISO 15924 names it: `Arab` for Arabic, Persian and Urdu, `Hebr` for Hebrew, `Latn`. */
export function scriptOf(locale: string): string | undefined {
  try {
    return new Intl.Locale(locale.replaceAll('_', '-')).maximize().script
  } catch {
    return undefined
  }
}
