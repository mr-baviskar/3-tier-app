import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_LANGUAGE, LANGUAGES, type LanguageCode, type LanguageMeta } from './languages';
import { detectLanguage, storeLanguage } from './detect';
import { DICTS } from './locales';
import type { TranslationKey } from './locales/types';

/** A `{token}` split out for callers that need to wrap pieces in JSX. */
export interface TranslationPart {
  type: 'text' | 'var';
  value: string;
}

type Vars = Record<string, string | number>;

interface I18nValue {
  /** The active language code. */
  language: LanguageCode;
  /** The active language's metadata (endonym label, direction, ...). */
  meta: LanguageMeta;
  /** All shipped languages, in switcher order. */
  languages: LanguageMeta[];
  /** Change the language and persist the manual choice. */
  setLanguage: (code: LanguageCode) => void;
  /** Translate a key, substituting `{name}` tokens from `vars`. */
  t: (key: TranslationKey, vars?: Vars) => string;
  /** Split a translated string into text / `{token}` segments for JSX composition. */
  tParts: (key: TranslationKey) => TranslationPart[];
}

const I18nContext = createContext<I18nValue | null>(null);

const TOKEN = /\{(\w+)\}/g;

/** Replace `{name}` tokens in `template` with values from `vars`. Unknown
 *  tokens are left untouched so a typo degrades to visible text, not a crash. */
function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(TOKEN, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
  );
}

/** Split a template into literal text and `{token}` segments. */
function splitParts(template: string): TranslationPart[] {
  const parts: TranslationPart[] = [];
  let last = 0;
  for (const match of template.matchAll(TOKEN)) {
    const start = match.index ?? 0;
    if (start > last) parts.push({ type: 'text', value: template.slice(last, start) });
    parts.push({ type: 'var', value: match[1] });
    last = start + match[0].length;
  }
  if (last < template.length) parts.push({ type: 'text', value: template.slice(last) });
  return parts;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    if (typeof window === 'undefined') return DEFAULT_LANGUAGE;
    return detectLanguage();
  });

  const setLanguage = useCallback((code: LanguageCode) => {
    setLanguageState(code);
    storeLanguage(code);
  }, []);

  // Keep the document language attribute (and thus a11y / font hints) in sync.
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  const meta = useMemo(
    () => LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0],
    [language],
  );

  const t = useCallback(
    (key: TranslationKey, vars?: Vars) => interpolate(DICTS[language][key], vars),
    [language],
  );

  const tParts = useCallback((key: TranslationKey) => splitParts(DICTS[language][key]), [language]);

  const value = useMemo<I18nValue>(
    () => ({ language, meta, languages: LANGUAGES, setLanguage, t, tParts }),
    [language, meta, setLanguage, t, tParts],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Access the active language and translation helpers. */
// eslint-disable-next-line react-refresh/only-export-components
export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within an I18nProvider');
  return ctx;
}
