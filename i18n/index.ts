import i18n from 'i18n-js';
import * as Localization from 'expo-localization';
import { translations } from './translations';

i18n.translations = translations;
i18n.enableFallback = true;
const deviceLocale = Localization.locale ?? 'en';
i18n.locale = deviceLocale.split('-')[0];

export default i18n;
