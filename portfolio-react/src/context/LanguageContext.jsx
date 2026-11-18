import { createContext, useContext, useEffect, useState } from 'react';
import { translations } from '../data/translations';
import { writePref } from '../lib/preferences.js';

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => (document.documentElement.lang === 'fr' ? 'fr' : 'en'));
  const t = translations[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.meta.title;
    const description = document.head.querySelector('meta[name="description"]');
    if (description) description.content = t.meta.description;
  }, [lang, t]);

  const toggleLang = () => {
    const next = lang === 'fr' ? 'en' : 'fr';
    writePref(window, 'lang', next);
    setLang(next);
  };

  return (
    <LanguageContext.Provider value={{ lang, t, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}
