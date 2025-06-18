import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { Building, Cannabis } from 'lucide-react-native';
import BusinessCard from '@/components/organisms/BusinessCard/BusinessCard';
import { Business } from '@/types/business';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';

interface BusinessListProps {
  businesses: Business[];
  loading: boolean;
  onBusinessPress: (business: Business) => void;
  onFollowPress: (business: Business) => void;
  followingBusinessIds?: string[];
  emptyTitle?: string;
  emptyDescription?: string;
  title?: string;
}

export default function BusinessList({
  businesses,
  loading,
  onBusinessPress,
  onFollowPress,
  followingBusinessIds = [],
  emptyTitle = 'No vendors found',
  emptyDescription = 'There are no vendors to display at this time.',
  title,
}: BusinessListProps) {
  const renderBusinessItem = ({ item }: { item: Business }) => (
    <BusinessCard
      business={item}
      onPress={() => onBusinessPress(item)}
      onFollow={() => onFollowPress(item)}
      isFollowing={followingBusinessIds.includes(item.id)}
    />
  );

  return (
    <FlatList
      data={businesses}
      renderItem={renderBusinessItem}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.listContainer}
      showsVerticalScrollIndicator={false}
      refreshing={loading}
      onRefresh={() => {}}
      ListHeaderComponent={
        title ? (
          <Text style={styles.headerTitle}>{title}</Text>
        ) : undefined
      }
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Cannabis size={48} color={COLORS.primary[500]} />
          <Text style={styles.emptyTitle}>{emptyTitle}</Text>
          <Text style={styles.emptyDescription}>{emptyDescription}</Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  listContainer: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  emptyTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  emptyDescription: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
    marginBottom: SPACING.md,
  },
});