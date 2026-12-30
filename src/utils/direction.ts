/*
 * A locale as `Intl` reads it, and its writing direction. No React here, so
 * the email components can use them on any server; ClientProvider re-exports
 * the direction.
 */

/** The locale of a tree without a provider, and of one whose locale can't be read. */
export const DEFAULT_LOCALE = 'en-US'

/**
 * A locale as the BCP 47 tag a `lang` takes: `en_US`, as many servers and
 * files write it, is `en-US`. One that can't be read is the default, so a bad
 * tag in a URL doesn't throw in the first component that formats a number.
 */
export function langTag(locale: string): string {
  try {
    return Intl.getCanonicalLocales(locale.replaceAll('_', '-'))[0] ?? DEFAULT_LOCALE
  } catch {
    return DEFAULT_LOCALE
  }
}

/**
 * Languages `Intl` has no data for, and whose it has that they go by. Asked
 * for one it lacks, it writes in the runtime's own language: the server's on
 * the server, and the reader's in the browser.
 */
const FORMATTED_AS: Record<string, string> = { ht: 'fr-HT' }

/**
 * A locale as the tag to format numbers and dates in, so that a server and
 * every browser write the same, and React has nothing to draw again. It is
 * the locale's own tag but for two:
 *
 * - Haitian Creole goes by Haitian French (`FORMATTED_AS`).
 * - Arabic in general, and in a country `Intl` has no Arabic of (`ar-US`),
 *   says its digits: 0 to 9. Left to itself, Safari writes ١٢ where a server,
 *   Chrome, and Firefox write 12. `ar-EG` and `ar-u-nu-arab` write ١٢ in all
 *   of them, and stay as they are.
 */
export function localeTag(locale: string): string {
  const tag = langTag(locale)
  const other = FORMATTED_AS[tag.split('-')[0]]
  if (other) return other
  const known = new Intl.NumberFormat(tag).resolvedOptions().locale
  return known === 'ar' || known === 'ar-001' ? new Intl.Locale(tag, { numberingSystem: 'latn' }).toString() : tag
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
