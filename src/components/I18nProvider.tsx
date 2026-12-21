'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Lang } from '@/lib/vedic/constants';

interface AppContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  dark: boolean;
  toggleDark: () => void;
  t: (ta: string, en: string) => string;
}

const AppContext = createContext<AppContextValue>({
  lang: 'ta',
  setLang: () => {},
  dark: false,
  toggleDark: () => {},
  t: (ta) => ta,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('ta');
  const [dark, setDark] = useState(false);

  // Read saved preferences after mount (localStorage does not exist during server render).
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    const savedLang = localStorage.getItem('vinnoli_lang') as Lang | null;
    if (savedLang === 'ta' || savedLang === 'en') setLangState(savedLang);
    const savedDark = localStorage.getItem('vinnoli_dark') === '1';
    if (savedDark) {
      setDark(true);
      document.documentElement.classList.add('dark');
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem('vinnoli_lang', l);
  };

  const toggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      localStorage.setItem('vinnoli_dark', next ? '1' : '0');
      document.documentElement.classList.toggle('dark', next);
      return next;
    });
  };

  const t = (ta: string, en: string) => (lang === 'ta' ? ta : en);

  return (
    <AppContext.Provider value={{ lang, setLang, dark, toggleDark, t }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
