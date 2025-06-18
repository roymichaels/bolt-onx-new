import React from 'react';
import { FlatList, StyleSheet, View, Text } from 'react-native';
import { BusinessProduct } from '@/types/business';
import { COLORS, SPACING, FONT_SIZES } from '@/utils/constants';
import ProductCard from '@/components/organisms/ProductCard/ProductCard';

interface ProductListProps {
  products: BusinessProduct[];
  loading?: boolean;
  onProductPress?: (product: BusinessProduct) => void;
}

export default function ProductList({ products, loading = false, onProductPress }: ProductListProps) {
  const renderItem = ({ item }: { item: BusinessProduct }) => (
    <ProductCard product={item} onPress={() => onProductPress?.(item)} />
  );

  return (
    <FlatList
      data={products}
      renderItem={renderItem}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.container}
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
  emptyContainer: {
    alignItems: 'center',
    padding: SPACING.lg,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.neutral[500],
  },
});
