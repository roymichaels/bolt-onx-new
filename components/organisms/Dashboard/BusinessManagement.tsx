import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Business } from '@/types/business';
import { BusinessService } from '@/services/business/BusinessService';
import BusinessProfileModal from '@/components/ui/BusinessProfileModal';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import i18n from '@/i18n';

interface BusinessManagementProps {
  onRefresh: () => void;
}

export default function BusinessManagement({ onRefresh }: BusinessManagementProps) {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Business | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    loadBusinesses();
  }, []);

  const loadBusinesses = async () => {
    setLoading(true);
    try {
      const all = await BusinessService.getAllBusinesses();
      setBusinesses(all);
    } finally {
      setLoading(false);
    }
  };

  const openModal = (biz: Business) => {
    setSelected(biz);
    setModalVisible(true);
  };

  const renderItem = ({ item }: { item: Business }) => (
    <TouchableOpacity style={styles.item} onPress={() => openModal(item)}>
      <Text style={styles.name}>{item.name}</Text>
      <Text style={styles.owner}>{item.ownerName}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{i18n.t('dashboardScreen.businessManagementTitle')}</Text>
        <Text style={styles.subtitle}>{i18n.t('dashboardScreen.businessManagementSubtitle')}</Text>
      </View>
      {loading ? (
        <ActivityIndicator color={COLORS.primary[500]} />
      ) : (
        <FlatList data={businesses} renderItem={renderItem} keyExtractor={(b) => b.id} />
      )}
      <BusinessProfileModal
        visible={modalVisible}
        onClose={() => {
          setModalVisible(false);
          onRefresh();
          loadBusinesses();
        }}
        business={selected}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginBottom: SPACING.lg },
  title: { fontSize: FONT_SIZES.xl, fontWeight: '700', color: COLORS.neutral[600], marginBottom: SPACING.xs },
  subtitle: { fontSize: FONT_SIZES.md, color: COLORS.neutral[300] },
  item: { paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.neutral[100] },
  name: { fontSize: FONT_SIZES.md, color: COLORS.neutral[700] },
  owner: { fontSize: FONT_SIZES.sm, color: COLORS.neutral[400] },
});
