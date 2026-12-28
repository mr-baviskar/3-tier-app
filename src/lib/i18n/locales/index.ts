import type { LanguageCode } from '../languages';
import type { Dict } from './types';
import { en } from './en';
import { mr } from './mr';
import { hi } from './hi';
import { es } from './es';
import { fr } from './fr';
import { de } from './de';
import { ja } from './ja';

/** Every shipped locale, keyed by code. Typed as a full record so adding a
 *  language to `LanguageCode` without a dictionary here is a build error. */
export const DICTS: Record<LanguageCode, Dict> = {
  en,
  mr,
  hi,
  es,
  fr,
  de,
  ja,
};

export type { Dict } from './types';
