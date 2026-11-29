import { createContext, useContext, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const LanguageContext = createContext();
export const useLanguage = () => useContext(LanguageContext);

export function LanguageProvider({ children }) {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith('ar') ? 'ar' : 'en';

  // Keep <html dir/lang> in sync with the active language
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleLanguage = () => {
    const next = lang === 'en' ? 'ar' : 'en';
    localStorage.setItem('lang', next); // first: the API layer reads it
    i18n.changeLanguage(next);
  };

  return (
    <LanguageContext.Provider value={{ lang, toggleLanguage }}>{children}</LanguageContext.Provider>
  );
}
