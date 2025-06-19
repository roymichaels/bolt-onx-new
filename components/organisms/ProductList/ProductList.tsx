import React from 'react';
import { FlatList, StyleSheet, View, Text } from 'react-native';
import { BusinessProduct } from '@/types/business';
import { COLORS, SPACING, FONT_SIZES } from '@/utils/constants';
import ProductCard from '@/components/organisms/ProductCard/ProductCard';

interface ProductListProps {
  products: BusinessProduct[];
  loading?: boolean;
  onProductPress?: (product: BusinessProduct) => void;
  numColumns?: number;
}

export default function ProductList({
  products,
  loading = false,
  onProductPress,
  numColumns = 1,
}: ProductListProps) {
  const renderItem = ({ item }: { item: BusinessProduct }) => (
    <View style={[styles.item, numColumns > 1 && styles.itemMultiColumn]}>
      <ProductCard product={item} onPress={() => onProductPress?.(item)} />
    </View>
  );

  return (
    <FlatList
      data={products}
      renderItem={renderItem}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.container}
      numColumns={numColumns}
      columnWrapperStyle={numColumns > 1 ? styles.row : undefined}
      refreshing={loading}
      onRefresh={() => {}}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No products found</Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  container: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  row: {
    flex: 1,
    justifyContent: 'space-between',
  },
  item: {
    flex: 1,
  },
  itemMultiColumn: {
    paddingHorizontal: SPACING.sm / 2,
  },
  emptyContainer: {
    alignItems: 'center',
    padding: SPACING.lg,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.neutral[500],
  },
});
