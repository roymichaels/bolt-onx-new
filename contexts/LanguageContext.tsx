import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { I18nManager, Platform } from 'react-native';
import * as Updates from 'expo-updates';
import i18n from '@/i18n';

interface LanguageContextProps {
  language: string;
  setLanguage: (lang: string) => void;
  toggleLanguage: () => void;
}

const LanguageContext = createContext<LanguageContextProps>({
  language: 'en',
  setLanguage: () => {},
  toggleLanguage: () => {},
});

export const LanguageProvider = ({ children }: { children: React.ReactNode }) => {
  const [language, setLanguageState] = useState('en');

  useEffect(() => {
    (async () => {
      const stored = await AsyncStorage.getItem('language');
      const lang = stored || 'en';
      setLanguageState(lang);
      i18n.locale = lang;
      const rtl = lang === 'he';
      if (Platform.OS === 'web') {
        document.documentElement.dir = rtl ? 'rtl' : 'ltr';
      }
      if (I18nManager.isRTL !== rtl) {
        I18nManager.allowRTL(rtl);
        I18nManager.forceRTL(rtl);
        if (Platform.OS !== 'web' && !__DEV__) {
          await Updates.reloadAsync();
        }
      }
    })();
  }, []);

  const setLanguage = async (lang: string) => {
    setLanguageState(lang);
    i18n.locale = lang;
    await AsyncStorage.setItem('language', lang);
    const rtl = lang === 'he';
    if (Platform.OS === 'web') {
      document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    }
    if (I18nManager.isRTL !== rtl) {
      I18nManager.allowRTL(rtl);
      I18nManager.forceRTL(rtl);
      if (Platform.OS !== 'web' && !__DEV__) {
        await Updates.reloadAsync();
      }
    }
  };

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'he' : 'en');
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
