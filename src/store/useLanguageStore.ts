import { create } from 'zustand';

export type Language = 'en' | 'am';

interface LanguageState {
  language: Language;
  setLanguage: (language: Language) => void;
}

const getInitialLanguage = (): Language =>
  typeof window !== 'undefined' && window.localStorage.getItem('language') === 'am'
    ? 'am'
    : 'en';

export const useLanguageStore = create<LanguageState>((set) => ({
  language: getInitialLanguage(),
  setLanguage: (language) => {
    window.localStorage.setItem('language', language);
    set({ language });
  },
}));
