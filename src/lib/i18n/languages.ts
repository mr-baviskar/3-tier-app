/**
 * The languages the public surfaces ship in. Order here is the order shown in
 * the switcher, so English stays first as the fallback.
 */
export type LanguageCode = 'en' | 'mr' | 'hi' | 'es' | 'fr' | 'de' | 'ja';

export interface LanguageMeta {
  code: LanguageCode;
  /** Endonym shown in the switcher (the language's own name). */
  label: string;
  /** English name, used for the accessible label and diagnostics. */
  english: string;
  /** BCP-47 primary subtags this language matches when auto-detecting. */
  prefixes: string[];
  dir: 'ltr' | 'rtl';
}

export const LANGUAGES: LanguageMeta[] = [
  { code: 'en', label: 'English', english: 'English', prefixes: ['en'], dir: 'ltr' },
  { code: 'mr', label: 'मराठी', english: 'Marathi', prefixes: ['mr'], dir: 'ltr' },
  { code: 'hi', label: 'हिंदी', english: 'Hindi', prefixes: ['hi'], dir: 'ltr' },
  { code: 'es', label: 'Español', english: 'Spanish', prefixes: ['es'], dir: 'ltr' },
  { code: 'fr', label: 'Français', english: 'French', prefixes: ['fr'], dir: 'ltr' },
  { code: 'de', label: 'Deutsch', english: 'German', prefixes: ['de'], dir: 'ltr' },
  { code: 'ja', label: '日本語', english: 'Japanese', prefixes: ['ja'], dir: 'ltr' },
];

export const DEFAULT_LANGUAGE: LanguageCode = 'en';

export const SUPPORTED_LANGUAGES: LanguageCode[] = LANGUAGES.map((l) => l.code);
