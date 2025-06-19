import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { ArrowLeft, Plus } from 'lucide-react-native';
import ProductList from '@/components/organisms/ProductList/ProductList';
import { useBusinessProducts } from '@/hooks/useBusinessProducts';
import { useBusinessCategories } from '@/hooks/useBusinessCategories';
import { useBusiness } from '@/hooks/useBusiness';
import { useGlobalState } from '@/hooks/useGlobalState';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import CreateProductModal from '@/components/organisms/CreateProductModal';
import CategoryBuilderModal from '@/components/organisms/CategoryBuilderModal';
import { BusinessService } from '@/services/business/BusinessService';
import i18n from '@/i18n';

export default function CatalogScreen() {
  const { username: id } = useLocalSearchParams<{ username: string }>();
  const { business } = useBusiness(id);
  const { currentUser } = useGlobalState();
  const { products, loading, refresh } = useBusinessProducts(id);
  const { categories } = useBusinessCategories(id);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);

  const categoryIds = useMemo(
    () => [
      'All',
      ...categories
        .filter((c) => c.name.toLowerCase().includes(search.toLowerCase()))
        .map((c) => c.id),
    ],
    [categories, search],
  );

  const filteredProducts = useMemo(() => {
    const list =
      selectedCategory === 'All'
        ? products
        : products.filter((p) => p.categoryId === selectedCategory);
    const q = search.toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (
          categories.find((c) => c.id === p.categoryId)?.name.toLowerCase() ||
          ''
        ).includes(q),
    );
  }, [products, selectedCategory, search, categories]);

  return (
    <SafeAreaView style={styles.container}>
      <GlobalHeader
        title={i18n.t('businessScreen.catalog')}
        showSearch
        onSearch={setSearch}
        showDashboardButton={false}
      />
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <ArrowLeft size={24} color={COLORS.neutral[600]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {i18n.t('businessScreen.catalog')}
        </Text>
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
        {currentUser?.username === business?.ownerId && (
          <TouchableOpacity
            style={styles.manageButton}
            onPress={() => setShowCategoryModal(true)}
          >
            <Text style={styles.manageText}>Manage</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
      <ProductList
        products={filteredProducts}
        loading={loading}
        onProductPress={(p) => router.push(`/${id}/product/${p.id}`)}
      />
      {currentUser?.username === business?.ownerId && (
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowCreateModal(true)}
        >
          <Plus size={24} color={COLORS.white} />
        </TouchableOpacity>
      )}
      <CreateProductModal
        visible={showCreateModal}
        businessId={business?.id}
        onClose={() => setShowCreateModal(false)}
        onCreateProduct={async (data) => {
          if (!business) return;
          await BusinessService.createBusinessProduct({
            ...data,
            businessId: business.id,
            businessSlug: business.slug,
          });
          await refresh();
        }}
      />
      <CategoryBuilderModal
        visible={showCategoryModal}
        businessId={business?.id}
        onClose={() => setShowCategoryModal(false)}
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
    flexDirection: 'row',
    alignItems: 'center',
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
  manageButton: {
    marginLeft: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.neutral[200],
  },
  manageText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.neutral[600],
    fontFamily: 'Inter-Medium',
  },
  addButton: {
    position: 'absolute',
    right: SPACING.lg,
    bottom: SPACING.lg,
    backgroundColor: COLORS.primary[500],
    borderRadius: BORDER_RADIUS.full,
    padding: SPACING.md,
  },
});
