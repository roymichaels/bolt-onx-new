import React from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING, BORDER_RADIUS } from '@/utils/constants';
import LanguageSwitcher from './LanguageSwitcher';
import i18n from '@/i18n';
import { useLanguage } from '@/contexts/LanguageContext';

interface AgeConfirmationModalProps {
  visible: boolean;
  onConfirm: () => void;
}

export default function AgeConfirmationModal({ visible, onConfirm }: AgeConfirmationModalProps) {
  // Subscribe to language changes so the modal re-renders when toggled
  useLanguage();

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onConfirm}>
        <SafeAreaView style={styles.container}>
          <Text style={styles.title}>{i18n.t('ageVerification.title')}</Text>
          <Text style={styles.message}>{i18n.t('ageVerification.message')}</Text>
        <View style={styles.switcherContainer}>
          <LanguageSwitcher />
        </View>
          <TouchableOpacity style={styles.button} onPress={onConfirm}>
            <Text style={styles.buttonText}>{i18n.t('ageVerification.confirm')}</Text>
          </TouchableOpacity>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
    backgroundColor: COLORS.neutral[50],
  },
  title: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  button: {
    backgroundColor: COLORS.primary[500],
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  buttonText: {
    color: COLORS.white,
    fontFamily: 'Inter-Bold',
    fontSize: 16,
  },
  switcherContainer: {
    marginBottom: SPACING.md,
  },
});
