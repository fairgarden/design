/*
 * The writing direction of a locale. No React here, so the email components
 * can read it on any server; ClientProvider re-exports it.
 */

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

/** The writing direction of a BCP 47 locale. */
export function getDirection(locale: string): Direction {
  try {
    const intlLocale = new Intl.Locale(locale) as LocaleWithTextInfo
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
