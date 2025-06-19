import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useLanguage } from '@/contexts/LanguageContext';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import i18n from '@/i18n';

export default function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.option, language === 'en' && styles.active]}
        onPress={() => setLanguage('en')}
      >
        <Text style={[styles.text, language === 'en' && styles.activeText]}>EN</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.option, language === 'he' && styles.active]}
        onPress={() => setLanguage('he')}
      >
        <Text style={[styles.text, language === 'he' && styles.activeText]}>HE</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: COLORS.neutral[200],
    borderRadius: BORDER_RADIUS.md,
    overflow: 'hidden',
  },
  option: {
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
  },
  text: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[600],
  },
  active: {
    backgroundColor: COLORS.primary[500],
  },
  activeText: {
    color: COLORS.white,
  },
});
