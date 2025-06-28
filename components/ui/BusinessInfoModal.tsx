import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, Pencil } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { Business } from '@/types/business';
import Avatar from './Avatar';

interface BusinessInfoModalProps {
  visible: boolean;
  business: Business | null;
  onClose: () => void;
  onEdit?: () => void;
}

export default function BusinessInfoModal({
  visible,
  business,
  onClose,
  onEdit,
}: BusinessInfoModalProps) {
  if (!business) return null;

  const address = business.address
    ? `${business.address.street}, ${business.address.city}, ${business.address.state} ${business.address.zipCode}`
    : undefined;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.iconButton}>
            <X size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
          <Text style={styles.title}>About {business.name}</Text>
          {onEdit ? (
            <TouchableOpacity onPress={onEdit} style={styles.iconButton}>
              <Pencil size={24} color={COLORS.neutral[600]} />
            </TouchableOpacity>
          ) : (
            <View style={styles.iconButton} />
          )}
        </View>
        <ScrollView
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}
        >
          {business.logo && (
            <Avatar source={business.logo} size="xl" style={styles.logo} />
          )}
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>🕒 HOURS</Text>
            <Text style={styles.info}>• Mon–Fri: 10 AM–8 PM</Text>
            <Text style={styles.info}>• Sat: 11 AM–6 PM</Text>
            <Text style={styles.info}>• Sun: Closed</Text>
            <Text style={styles.info}>Open now ✅</Text>
          </View>
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>📍 LOCATION</Text>
            <Text style={styles.info}>
              {address || '123 Main St, Springfield'}
            </Text>
            <Text style={styles.link}>Open in Maps →</Text>
          </View>
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>📞 CONTACT</Text>
            <Text style={styles.info}>
              {business.phone || '(555) 123-4567'}
            </Text>
            <Text style={styles.info}>
              {business.ownerId || 'hello@greenleaf.com'}
            </Text>
          </View>
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>🌐 WEB & SOCIAL</Text>
            <Text style={styles.info}>• Website</Text>
            <Text style={styles.info}>• Social</Text>
            <Text style={styles.info}>• Social</Text>
          </View>
          <Text style={styles.rating}>★★★★☆ (4.7/5 from 128 reviews)</Text>
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>❓ FAQ</Text>
            <Text style={styles.info}>Q: Do you deliver?</Text>
            <Text style={styles.info}>A: Yes—orders over $50 ship free!</Text>
          </View>
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>⚖️ Policies</Text>
            <Text style={styles.info}>• Returns & Refunds</Text>
            <Text style={styles.info}>• Privacy Policy</Text>
          </View>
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
  iconButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BORDER_RADIUS.full,
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
  },
  body: { padding: SPACING.md },
  logo: { alignSelf: 'center', marginBottom: SPACING.md },
  section: { marginBottom: SPACING.lg },
  sectionHeader: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  rating: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  link: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary[500],
    marginTop: SPACING.xs,
  },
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
