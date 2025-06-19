import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import ProductList from '@/components/organisms/ProductList/ProductList';
import { useBusinessProducts } from '@/hooks/useBusinessProducts';
import { useBusinessCategories } from '@/hooks/useBusinessCategories';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import i18n from '@/i18n';

export default function CatalogScreen() {
  const { username: id } = useLocalSearchParams<{ username: string }>();
  const { products, loading } = useBusinessProducts(id);
  const { categories } = useBusinessCategories(id);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categoryIds = useMemo(
    () => ['All', ...categories.map((c) => c.id)],
    [categories]
  );

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'All') return products;
    return products.filter((p) => p.categoryId === selectedCategory);
  }, [products, selectedCategory]);

  return (
    <SafeAreaView style={styles.container}>
      <GlobalHeader
        title={i18n.t('businessScreen.catalog')}
        showSearch={false}
        showDashboardButton={false}
      />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color={COLORS.neutral[600]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{i18n.t('businessScreen.catalog')}</Text>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categories}
      >
        {categoryIds.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[
              styles.categoryItem,
              selectedCategory === cat && styles.categoryItemActive,
            ]}
            onPress={() => setSelectedCategory(cat)}
          >
            <Text
              style={[
                styles.categoryText,
                selectedCategory === cat && styles.categoryTextActive,
              ]}
            >
              {cat === 'All'
                ? i18n.t('messagesScreen.filterAll')
                : categories.find((c) => c.id === cat)?.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <ProductList
        products={filteredProducts}
        loading={loading}
        onProductPress={(p) => router.push(`/${id}/product/${p.id}`)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[100],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[800],
  },
  backButton: {
    padding: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  categories: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  categoryItem: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[700],
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
  },
  categoryItemActive: {
    backgroundColor: COLORS.primary[500],
    borderColor: COLORS.primary[500],
  },
  categoryText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[500],
  },
  categoryTextActive: {
    color: COLORS.white,
  },
});
