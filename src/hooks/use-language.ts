import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { en, type TranslationDictionary } from '@/data/translations/en';
import { ne } from '@/data/translations/ne';
export type Language = 'en' | 'ne';

const STORAGE_KEY = 'brb_language';
const LANGUAGE_EVENT = 'brb:language-change';

// Layout effects are client-only; this keeps server rendering warning-free.
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const DICTIONARIES = {
  en,
  ne,
} as Record<Language, TranslationDictionary>;

const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'] as const;

export function readStoredLanguage(): Language {
  if (typeof window === 'undefined') {
    return 'en';
  }
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === 'ne' ? 'ne' : 'en';
}

export function setStoredLanguage(lang: Language): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, lang);
  document.documentElement.lang = lang;
  document.documentElement.dataset.lang = lang;
  document.documentElement.dataset.i18nReady = '1';
  window.dispatchEvent(new CustomEvent<Language>(LANGUAGE_EVENT, { detail: lang }));
}

/**
 * Formats an integer according to the active locale (ASCII or Devanagari numerals).
 */
export function formatLocaleNumber(value: number, lang: Language): string {
  const formatted = value.toLocaleString(lang === 'ne' ? 'ne-NP' : 'en-US');
  if (lang !== 'ne') {
    return formatted;
  }
  return formatted.replace(/\d/g, (digit) => DEVANAGARI_DIGITS[Number(digit)] ?? digit);
}

/**
 * Formats natural generation headers (e.g., "19th Generation" / "१९ औं पुस्ता").
 */
export function formatGenerationHeader(gen: number, lang: Language): string {
  if (lang === 'ne') {
    return `${formatLocaleNumber(gen, 'ne')} औं पुस्ता`;
  }
  const mod100 = gen % 100;
  let suffix = 'th';
  if (mod100 < 11 || mod100 > 13) {
    if (gen % 10 === 1) suffix = 'st';
    else if (gen % 10 === 2) suffix = 'nd';
    else if (gen % 10 === 3) suffix = 'rd';
  }
  return `${gen}${suffix} Generation`;
}

const EN_MIDDLE_POSITIONS = [
  'Eldest',
  'Second',
  'Third',
  'Fourth',
  'Fifth',
  'Sixth',
  'Seventh',
  'Eighth',
  'Ninth',
  'Tenth',
] as const;

const NE_MIDDLE_POSITIONS = [
  'जेठो',
  'माइलो',
  'साइलो',
  'काइलो',
  'ठाइलो',
  'अन्तरे',
  'जन्तरे',
  'खन्तरे',
  'मन्तरे',
] as const;

/**
 * Formats sibling birth-order position (1 = Eldest/जेठो, last = Youngest/कान्छो,
 * with middle positions filled sequentially).
 */
export function formatSiblingPosition(
  order: number,
  totalSiblings: number,
  lang: Language
): string {
  const safeOrder = Math.max(1, Math.floor(order));
  const safeTotal = Math.max(safeOrder, Math.floor(totalSiblings));

  if (lang === 'ne') {
    if (safeOrder === 1) return 'जेठो';
    if (safeTotal >= 2 && safeOrder === safeTotal) return 'कान्छो';
    const neLabel = NE_MIDDLE_POSITIONS[safeOrder - 1];
    if (neLabel) return neLabel;
    return `${formatLocaleNumber(safeOrder, 'ne')} औं`;
  }

  if (safeOrder === 1) return 'Eldest';
  if (safeTotal >= 2 && safeOrder === safeTotal) return 'Youngest';
  const enLabel = EN_MIDDLE_POSITIONS[safeOrder - 1];
  if (enLabel) return enLabel;
  return `${safeOrder}th`;
}

/**
 * React hook synchronizing English/Nepali language state across all Astro React islands.
 */
export function useLanguage() {
  const [language, setLanguageState] = useState<Language>('en');

  // Apply the stored language synchronously after hydration, before the browser
  // paints. The server-rendered English markup stays hidden until this runs.
  useIsomorphicLayoutEffect(() => {
    const initial = readStoredLanguage();
    setLanguageState(initial);
    document.documentElement.lang = initial;
    document.documentElement.dataset.lang = initial;
    // Reveal body synchronously after React applies the stored language
    requestAnimationFrame(() => {
      document.documentElement.dataset.i18nReady = '1';
    });

    const handleLanguageChange = (event: Event) => {
      const custom = event as CustomEvent<Language>;
      if (custom.detail === 'en' || custom.detail === 'ne') {
        setLanguageState(custom.detail);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setLanguageState(event.newValue === 'ne' ? 'ne' : 'en');
      }
    };

    window.addEventListener(LANGUAGE_EVENT, handleLanguageChange);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(LANGUAGE_EVENT, handleLanguageChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    setStoredLanguage(next);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'en' ? 'ne' : 'en');
  }, [language, setLanguage]);

  return {
    language,
    setLanguage,
    toggleLanguage,
    t: DICTIONARIES[language] as unknown as typeof en,
  };
}
