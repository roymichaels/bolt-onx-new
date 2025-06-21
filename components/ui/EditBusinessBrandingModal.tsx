import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { X } from 'lucide-react-native';
import Input from './Input';
import Button from './Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { BusinessService } from '@/services/business/BusinessService';

interface EditBusinessBrandingModalProps {
  visible: boolean;
  onClose: () => void;
  businessId: string;
  currentPrimary?: string;
  currentSecondary?: string;
  onSaved?: () => void;
}

export default function EditBusinessBrandingModal({
  visible,
  onClose,
  businessId,
  currentPrimary,
  currentSecondary,
  onSaved,
}: EditBusinessBrandingModalProps) {
  const [primaryColor, setPrimaryColor] = useState(currentPrimary || '');
  const [secondaryColor, setSecondaryColor] = useState(currentSecondary || '');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) {
      setPrimaryColor(currentPrimary || '');
      setSecondaryColor(currentSecondary || '');
    }
  }, [visible, currentPrimary, currentSecondary]);

  const handleSave = async () => {
    setLoading(true);
    try {
      await BusinessService.updateBusiness(businessId, {
        primaryColor,
        secondaryColor,
      });
      onSaved?.();
      onClose();
    } catch (err) {
      console.error('Save branding error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setPrimaryColor(currentPrimary || '');
    setSecondaryColor(currentSecondary || '');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={handleClose}
      presentationStyle="pageSheet"
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <X size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Branding</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.content}>
          <Input
            label="Primary Color"
            value={primaryColor}
            onChangeText={setPrimaryColor}
            placeholder="#B99C5A"
            autoCapitalize="none"
          />
          <Input
            label="Secondary Color"
            value={secondaryColor}
            onChangeText={setSecondaryColor}
            placeholder="#657786"
            autoCapitalize="none"
          />
        </View>
        <View style={styles.footer}>
          <Button
            title="Cancel"
            onPress={handleClose}
            variant="outline"
            style={styles.cancelButton}
            disabled={loading}
          />
          <Button
            title="Save"
            onPress={handleSave}
            loading={loading}
            style={styles.saveButton}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.neutral[50] },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  closeButton: { padding: SPACING.sm },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
  },
  headerSpacer: { width: 40 },
  content: { flex: 1, padding: SPACING.lg },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
    gap: SPACING.sm,
  },
  cancelButton: { flex: 1 },
  saveButton: { flex: 1 },
});
