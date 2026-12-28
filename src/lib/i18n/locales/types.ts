import type { en } from './en';

/** Every key defined in the English source of truth. */
export type TranslationKey = keyof typeof en;

/** A complete locale: exactly the same keys as English, no more, no fewer. */
export type Dict = Record<TranslationKey, string>;
