import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { uz } from './locales/uz';
import { ru } from './locales/ru';
import { en } from './locales/en';

const supportedLanguages = ['uz', 'ru', 'en'] as const;
type AppLanguage = (typeof supportedLanguages)[number];

const getSavedLanguage = (): AppLanguage => {
  const savedLanguage = localStorage.getItem('skillmap-lang');
  return supportedLanguages.includes(savedLanguage as AppLanguage)
    ? (savedLanguage as AppLanguage)
    : 'uz';
};

i18n.use(initReactI18next).init({
  resources: {
    uz: { translation: uz },
    ru: { translation: ru },
    en: { translation: en },
  },
  lng: getSavedLanguage(),
  supportedLngs: supportedLanguages,
  load: 'languageOnly',
  fallbackLng: 'uz',
  interpolation: {
    escapeValue: false,
  },
});

export const changeAppLanguage = async (lang: AppLanguage) => {
  await i18n.changeLanguage(lang);
  localStorage.setItem('skillmap-lang', lang);
};

export default i18n;
