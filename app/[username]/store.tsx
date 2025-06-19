import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, FlatList, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { ShoppingCart, MessageCircle, Heart } from 'lucide-react-native';
import Button from '@/components/ui/Button';
import ProductCard from '@/components/organisms/ProductCard/ProductCard';
import { useBusiness } from '@/hooks/useBusiness';
import { useBusinessProducts } from '@/hooks/useBusinessProducts';
import { useBusinessCategories } from '@/hooks/useBusinessCategories';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, BREAKPOINTS } from '@/utils/constants';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';

export default function BusinessStoreScreen() {
  const { username: id } = useLocalSearchParams<{ username: string }>();
  const { business } = useBusiness(id);
  const { products } = useBusinessProducts(id);
  const { categories } = useBusinessCategories(id);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});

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

  const addToCart = (id: string) => {
    setCart(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  };

  const cartCount = useMemo(() => Object.values(cart).reduce((a, b) => a + b, 0), [cart]);

  const screenWidth = Dimensions.get('window').width;
  const numColumns = screenWidth >= BREAKPOINTS.lg ? 3 : screenWidth >= BREAKPOINTS.md ? 2 : 1;

  return (
    <SafeAreaView style={styles.container}>
      <GlobalHeader
        title={business?.name || ''}
        showSearch
        onSearch={setSearch}
        showDashboardButton={false}
      />
      <ScrollView stickyHeaderIndices={[2]} showsVerticalScrollIndicator={false}>
        {business?.banner ? (
          <Image source={{ uri: business.banner }} style={styles.banner} />
        ) : (
          <View style={styles.bannerPlaceholder} />
        )}
        <View style={styles.header}>
          {business?.logo && (
            <Image source={{ uri: business.logo }} style={styles.logo} />
          )}
          {business?.description && (
            <Text style={styles.tagline}>{business.description}</Text>
          )}
        </View>
        <View style={styles.categoryTabs}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categoryIds.map(cat => (
              <TouchableOpacity
                key={cat}
                style={[styles.categoryItem, selectedCategory === cat && styles.categoryActive]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text style={[styles.categoryText, selectedCategory === cat && styles.categoryTextActive]}>
                  {cat === 'All' ? 'All' : categories.find(c => c.id === cat)?.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
        <FlatList
          data={filteredProducts}
          renderItem={({ item }) => (
            <View style={styles.productItem}>
              <ProductCard product={item} onPress={() => router.push(`/${id}/product/${item.id}`)} />
              <View style={styles.cardActions}>
                <Button title="Add to Cart" onPress={() => addToCart(item.id)} size="sm" style={styles.addButton} />
                <Button title="View" onPress={() => router.push(`/${id}/product/${item.id}`)} variant="outline" size="sm" />
              </View>
            </View>
          )}
          keyExtractor={item => item.id}
          numColumns={numColumns}
          columnWrapperStyle={numColumns > 1 ? styles.row : undefined}
          contentContainerStyle={styles.products}
        />
        {/* Optional sections could go here */}
      </ScrollView>
      {cartCount > 0 && (
        <BlurView intensity={50} tint="dark" style={styles.cartBar}>
          <View style={styles.cartInfo}>
            <ShoppingCart size={20} color={COLORS.white} />
            <Text style={styles.cartText}>{cartCount} items</Text>
          </View>
          <Button title="Checkout" onPress={() => {}} />
        </BlurView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  banner: {
    width: '100%',
    height: 200,
  },
  bannerPlaceholder: {
    width: '100%',
    height: 200,
    backgroundColor: COLORS.neutral[200],
  },
  header: {
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.neutral[100],
  },
  logo: {
    width: 100,
    height: 100,
    borderRadius: BORDER_RADIUS.full,
    marginBottom: SPACING.sm,
  },
  tagline: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    textAlign: 'center',
  },
  categoryTabs: {
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    backgroundColor: COLORS.neutral[50],
  },
  categoryItem: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.neutral[700],
    marginRight: SPACING.sm,
  },
  categoryActive: {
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
  products: {
    padding: SPACING.md,
    paddingBottom: 100,
  },
  row: {
    flex: 1,
    justifyContent: 'space-between',
  },
  productItem: {
    flex: 1,
    marginBottom: SPACING.lg,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
  },
  addButton: {
    marginRight: SPACING.sm,
    flex: 1,
  },
  cartBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cartInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartText: {
    color: COLORS.white,
    marginLeft: SPACING.sm,
    fontFamily: 'Inter-Medium',
  },
});
