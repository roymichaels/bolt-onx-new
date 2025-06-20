import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Alert } from 'react-native';
import { X, Ban, Trash2, CheckCircle } from 'lucide-react-native';
import { Business } from '@/types/business';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import Button from './Button';
import Avatar from './Avatar';
import { BusinessService } from '@/services/business/BusinessService';
import { useGlobalState } from '@/hooks/useGlobalState';
import { isAdminOrAbove } from '@/utils/helpers';
import { UserRole } from '@/types';
import i18n from '@/i18n';

interface BusinessProfileModalProps {
  visible: boolean;
  onClose: () => void;
  business: Business | null;
  onDelete?: (businessId: string) => void;
}

export default function BusinessProfileModal({ visible, onClose, business, onDelete }: BusinessProfileModalProps) {
  const { currentUser } = useGlobalState();
  const [status, setStatus] = useState<'active' | 'banned'>('active');

  useEffect(() => {
    if (visible && business) {
      BusinessService.getBusinessStatus(business.id).then((s) => {
        setStatus(s?.status || 'active');
      });
    }
  }, [visible, business]);

  if (!business) return null;

  const canManage =
    currentUser?.username === business.ownerId ||
    isAdminOrAbove(currentUser?.role as UserRole);

  const handleDelete = () => {
    Alert.alert(i18n.t('general.delete'), i18n.t('dashboardScreen.deleteBusinessConfirm'), [
      { text: i18n.t('general.cancel'), style: 'cancel' },
      {
        text: i18n.t('general.delete'),
        style: 'destructive',
        onPress: async () => {
          await BusinessService.deleteBusiness(business.id);
          onDelete?.(business.id);
          onClose();
        },
      },
    ]);
  };

  const handleToggleBan = () => {
    const newStatus = status === 'active' ? 'banned' : 'active';
    BusinessService.setBusinessStatus(business.id, newStatus, currentUser?.username);
    setStatus(newStatus);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <X size={24} color={COLORS.neutral[600]} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{business.name}</Text>
            <View style={styles.headerSpacer} />
          </View>
          <View style={styles.content}>
            <Avatar source={business.logo} name={business.name} size="lg" />
            <Text style={styles.ownerText}>Owner: {business.ownerName}</Text>
            <Text style={styles.descText}>{business.description}</Text>
          </View>
          {canManage && (
            <View style={styles.actions}>
              <Button
                title={status === 'active' ? i18n.t('dashboardScreen.banBusiness') : i18n.t('dashboardScreen.reactivateBusiness')}
                onPress={handleToggleBan}
                variant="outline"
                size="sm"
                style={styles.actionButton}
              />
              <Button
                title={i18n.t('general.delete')}
                onPress={handleDelete}
                variant="outline"
                size="sm"
                style={styles.actionButton}
              />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' },
  container: { backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.lg, padding: SPACING.lg, width: 320 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.md },
  closeButton: { padding: SPACING.sm },
  headerTitle: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: COLORS.neutral[600] },
  headerSpacer: { width: 24 },
  content: { alignItems: 'center' },
  ownerText: { marginTop: SPACING.sm, fontSize: FONT_SIZES.sm, color: COLORS.neutral[500] },
  descText: { marginTop: SPACING.sm, fontSize: FONT_SIZES.sm, color: COLORS.neutral[600], textAlign: 'center' },
  actions: { flexDirection: 'row', justifyContent: 'space-around', marginTop: SPACING.lg },
  actionButton: { flex: 1, marginHorizontal: SPACING.xs },
});
