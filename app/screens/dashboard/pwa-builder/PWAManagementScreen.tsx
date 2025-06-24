import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import { useTenantPWAs } from '@/hooks/useTenantPWAs';
import { COLORS, SPACING, BORDER_RADIUS } from '@/utils/constants';
import { Pencil, Share as ShareIcon } from 'lucide-react-native';

export default function PWAManagementScreen() {
  const { deployments, loading, refresh } = useTenantPWAs();

  const handleShare = async (url: string) => {
    try {
      await Share.share({ message: url });
    } catch (err) {
      console.error('PWAManagement: share failed', err);
    }
  };

  const renderItem = ({ item }: any) => (
    <View style={styles.item}>
      <View style={{ flex: 1 }}>
        <Text style={styles.url}>{item.url}</Text>
        <Text style={styles.date}>{new Date(item.createdAt).toLocaleString()}</Text>
      </View>
      <TouchableOpacity style={styles.action} onPress={() => {}}>
        <Pencil size={20} color={COLORS.neutral[600]} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.action} onPress={() => handleShare(item.url)}>
        <ShareIcon size={20} color={COLORS.neutral[600]} />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <GlobalHeader title="PWA Deployments" onRefresh={refresh} showSearch={false} />
      <FlatList
        data={deployments}
        keyExtractor={(d) => d.id}
        renderItem={renderItem}
        refreshing={loading}
        onRefresh={refresh}
        contentContainerStyle={deployments.length ? undefined : styles.empty}
        ListEmptyComponent={<Text style={styles.emptyText}>No deployments found.</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  url: { flexWrap: 'wrap', color: COLORS.neutral[800] },
  date: { color: COLORS.neutral[500], fontSize: 12 },
  action: {
    padding: SPACING.sm,
    marginLeft: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.neutral[100],
  },
  empty: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: COLORS.neutral[600] },
});
