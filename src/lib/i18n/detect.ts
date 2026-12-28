import { DEFAULT_LANGUAGE, LANGUAGES, type LanguageCode } from './languages';

const STORAGE_KEY = 't3.language';

/** Map a BCP-47 tag (e.g. "pt-BR") to the best supported language, or null. */
export function resolveTag(tag: string | undefined | null): LanguageCode | null {
  if (!tag) return null;
  const primary = tag.toLowerCase().split(/[-_]/)[0];
  const hit = LANGUAGES.find((l) => l.prefixes.includes(primary));
  return hit ? hit.code : null;
}

/** Read a persisted manual choice, if any (browser only). */
export function readStoredLanguage(): LanguageCode | null {
  try {
    return resolveTag(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function storeLanguage(code: LanguageCode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, code);
  } catch {
    /* storage can be unavailable (private mode) - the choice just won't persist */
  }
}

/**
 * Coarse region -> language hint from the resolved timezone. Only consulted
 * when the browser's own preference list contains nothing we ship, so it is a
 * last-resort nudge rather than an override of an explicit browser choice.
 */
function regionHint(): LanguageCode | null {
  let tz = '';
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return null;
  }
  if (/^Asia\/(Kolkata|Calcutta)$/.test(tz)) return 'mr';
  if (/^Asia\/Tokyo$/.test(tz)) return 'ja';
  if (/^Europe\/(Madrid|Lisbon)$/.test(tz) || /^America\/(Mexico_City|Bogota|Lima|Santiago|Buenos_Aires)/.test(tz)) {
    return 'es';
  }
  if (/^Europe\/Paris$/.test(tz) || /^Africa\/(Abidjan|Dakar|Algiers|Casablanca)/.test(tz)) return 'fr';
  if (/^Europe\/(Berlin|Vienna|Zurich)$/.test(tz)) return 'de';
  return null;
}

/**
 * Detect the visitor's language from, in order: a persisted manual choice, the
 * browser's preference list, a coarse timezone/region hint, and finally
 * English. Browser-only; safe to call during render as an initial value.
 */
export function detectLanguage(): LanguageCode {
  const stored = readStoredLanguage();
  if (stored) return stored;

  if (typeof navigator !== 'undefined') {
    const tags = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const tag of tags) {
      const hit = resolveTag(tag);
      if (hit) return hit;
    }
  }

  return regionHint() ?? DEFAULT_LANGUAGE;
}
