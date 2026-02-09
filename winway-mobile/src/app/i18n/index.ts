import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';
import {I18nManager} from 'react-native';
import fr from './locales/fr.json';
import ar from './locales/ar.json';

let currentLang = 'fr';

export function initI18n() {
  if (!i18n.isInitialized) {
    let deviceLang = 'fr';
    try {
      const ExpoLoc = require('expo-localization');
      const locales = ExpoLoc.getLocales ? ExpoLoc.getLocales() : [];
      if (locales.length > 0) {
        deviceLang = locales[0].languageCode ?? 'fr';
      } else if (ExpoLoc?.locale) {
        deviceLang = String(ExpoLoc.locale).split('-')[0];
      }
    } catch (e) {
      console.log('Error getting locale', e);
    }
    currentLang = deviceLang === 'ar' ? 'ar' : 'fr';
    i18n
      .use(initReactI18next)
      .init({
        compatibilityJSON: 'v3',
        lng: currentLang,
        fallbackLng: 'fr',
        resources: {fr: {translation: fr}, ar: {translation: ar}},
        interpolation: {escapeValue: false},
      });
  }
}

// Auto-initialize if not already done
initI18n();

export function isRTL() {
  return I18nManager.isRTL || currentLang === 'ar';
}

export function setLanguage(lng: 'fr' | 'ar') {
  currentLang = lng;
  i18n.changeLanguage(lng);
}

export const t = (key: string, options?: any): string => i18n.t(key, options) as unknown as string;
