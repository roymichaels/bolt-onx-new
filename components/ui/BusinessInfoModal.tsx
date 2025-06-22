import React from 'react';
import { Modal, View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING, FONT_SIZES } from '@/utils/constants';
import { Business } from '@/types/business';
import Button from './Button';

interface BusinessInfoModalProps {
  visible: boolean;
  business: Business | null;
  onClose: () => void;
}

export default function BusinessInfoModal({ visible, business, onClose }: BusinessInfoModalProps) {
  if (!business) return null;

  const address = business.address
    ? `${business.address.street}, ${business.address.city}, ${business.address.state} ${business.address.zipCode}`
    : undefined;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Business Info</Text>
          <Button title="Close" onPress={onClose} variant="outline" size="sm" />
        </View>
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.name}>{business.name}</Text>
          <Text style={styles.description}>{business.description}</Text>
          {business.website && (
            <Text style={styles.info}>Website: {business.website}</Text>
          )}
          {business.phone && (
            <Text style={styles.info}>Phone: {business.phone}</Text>
          )}
          {address && <Text style={styles.info}>Address: {address}</Text>}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
  },
  body: { padding: SPACING.md },
  name: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
  },
  description: {
    fontSize: FONT_SIZES.md,
    color: COLORS.neutral[600],
    marginBottom: SPACING.md,
  },
  info: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.neutral[500],
    marginBottom: SPACING.xs,
  },
});
