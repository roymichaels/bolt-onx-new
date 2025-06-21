import React from 'react';
import { Modal, View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Button from './Button';
import { COLORS, SPACING } from '@/utils/constants';
import i18n from '@/i18n';

interface KYCModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: () => void;
  loading?: boolean;
}

export default function KYCModal({ visible, onClose, onSubmit, loading }: KYCModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <Text style={styles.title}>{i18n.t('kycModal.title')}</Text>
        <Text style={styles.message}>{i18n.t('kycModal.message')}</Text>
        <View style={styles.buttons}>
          <Button
            title={i18n.t('general.cancel')}
            onPress={onClose}
            variant="outline"
            style={styles.button}
          />
          <Button
            title={i18n.t('kycModal.submit')}
            onPress={onSubmit}
            loading={loading}
            style={styles.button}
          />
        </View>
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
    color: COLORS.neutral[700],
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  buttons: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  button: {
    flex: 1,
  },
});
