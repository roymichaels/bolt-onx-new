import React, { useState, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useLocalSearchParams } from 'expo-router';
import { ShoppingCart, Plus, Filter } from 'lucide-react-native';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';

import FrostedCard from '@/components/ui/FrostedCard';
import SliderBanner from '@/components/organisms/SliderBanner';
import Button from '@/components/ui/Button';
import ChatWidget from '@/components/ui/ChatWidget';
import ProductCard from '@/components/organisms/ProductCard/ProductCard';
import SearchBar from '@/components/ui/SearchBar';
import CategoryBuilderModal from '@/components/organisms/CategoryBuilderModal';
import BusinessBottomTabs from '@/components/ui/BusinessBottomTabs';
import CreateBusinessPostModal from '@/components/organisms/CreateBusinessPostModal';
import FilterModal, {
  SortOrder,
} from '@/components/organisms/FilterModal/FilterModal';
import EditBusinessImagesModal from '@/components/ui/EditBusinessImagesModal';
import ImagePreviewModal from '@/components/ui/ImagePreviewModal';

import { useBusiness } from '@/hooks/useBusiness';
import { useBusinessProducts } from '@/hooks/useBusinessProducts';
import { useBusinessCategories } from '@/hooks/useBusinessCategories';
import { useGlobalState } from '@/hooks/useGlobalState';
import CreateProductModal from '@/components/organisms/CreateProductModal';
import { BusinessService } from '@/services/business/BusinessService';
import {
  COLORS,
  SPACING,
  FONT_SIZES,
  BREAKPOINTS,
  BORDER_RADIUS,
} from '@/utils/constants';
import { UserRole } from '@/types';

const getRoleLevel = (role?: UserRole): number => {
  if (!role) return 1;
  if (role === UserRole.SuperAdmin) return 5;
  if (role === UserRole.InternalAdmin) return 4;
  if (role === UserRole.Vendor || role === UserRole.Client) return 3;
  if (role.includes('team')) return 2;
  return 1;
};

export default function BusinessScreen() {
  const params = useLocalSearchParams<{
    username?: string;
    businessSlug?: string;
  }>();
  const id = (params.username || params.businessSlug) as string | undefined;
  const { business } = useBusiness(id);
  const { products, refresh } = useBusinessProducts(id);
  const { categories } = useBusinessCategories(id);
  const { width: screenWidth } = useWindowDimensions();

  const [cart, setCart] = useState<Record<string, number>>({});
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);
  const [sortOrder, setSortOrder] = useState<SortOrder>('none');
  const [showEditImages, setShowEditImages] = useState(false);
  const [previewLogo, setPreviewLogo] = useState(false);
  const { currentUser } = useGlobalState();
  const scrollRef = useRef<ScrollView>(null);

  // Force 2 columns for business feed
  const numColumns = 2;
  const itemWidth = screenWidth / numColumns - SPACING.sm * 2;
  // Offset for the staggered layout
  const columnOffset = itemWidth / 2;

  const addToCart = (pid: string) => {
    setCart((prev) => ({ ...prev, [pid]: (prev[pid] || 0) + 1 }));
  };

  const filteredProducts = useMemo(() => {
    let list = products;
    if (selectedCategory !== 'All') {
      list = list.filter((p) => p.categoryId === selectedCategory);
    }
    const q = search.toLowerCase();
    list = q
      ? list.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q),
        )
      : list;

    if (sortOrder === 'priceAsc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortOrder === 'priceDesc') {
      list = [...list].sort((a, b) => b.price - a.price);
    }

    return list;
  }, [products, search, selectedCategory, sortOrder]);

  const chatUsernames = business?.chatRepresentatives?.length
    ? business.chatRepresentatives
    : business
      ? [business.ownerId]
      : [];

  const isOwner = currentUser?.username === business?.ownerId;
  const isVendorOrAbove = currentUser
    ? getRoleLevel(currentUser.role as UserRole) >= 3
    : false;

  if (!business) return null;

  return (
    <LinearGradient
      colors={[COLORS.neutral[900], COLORS.neutral[800]]}
      style={styles.bg}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <GlobalHeader
          title={business.name}
          logoUri={business.logo}
          showSearch={false}
          showDashboardButton={false}
          onLogoPreview={() => setPreviewLogo(true)}
          onLogoUpload={() => setShowEditImages(true)}
        />
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <SliderBanner images={business.banner ? [business.banner] : []} />

          <View style={styles.searchRow}>
            <View style={styles.searchBarWrapper}>
              <SearchBar
                placeholder="Search products"
                value={search}
                onChangeText={setSearch}
              />
            </View>
            <TouchableOpacity
              style={styles.filterButton}
              onPress={() => setFilterVisible(true)}
            >
              <Filter size={20} color={COLORS.white} />
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryList}
          >
            {currentUser?.username === business.ownerId && (
              <TouchableOpacity
                style={styles.categoryItem}
                onPress={() => setShowCategoryModal(true)}
              >
                <Plus size={16} color={COLORS.white} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[
                styles.categoryItem,
                selectedCategory === 'All' && styles.categoryActive,
              ]}
              onPress={() => setSelectedCategory('All')}
            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === 'All' && styles.categoryTextActive,
                ]}
              >
                All
              </Text>
            </TouchableOpacity>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryItem,
                  selectedCategory === cat.id && styles.categoryActive,
                ]}
                onPress={() => setSelectedCategory(cat.id)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    selectedCategory === cat.id && styles.categoryTextActive,
                  ]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <FrostedCard style={styles.productsCard}>
            <View style={styles.masonryGrid}>
              <View style={styles.column}>
                {filteredProducts
                  .filter((_, idx) => idx % 2 === 0)
                  .map((p) => (
                    <View
                      key={p.id}
                      style={[styles.gridItem, { width: itemWidth }]}
                    >
                      <ProductCard product={p} onPress={() => {}} />
                      <Button
                        title="Add to Cart"
                        onPress={() => addToCart(p.id)}
                        size="sm"
                        style={styles.addButton}
                        variant="ghost"
                      />
                    </View>
                  ))}
              </View>
              <View style={[styles.column, { marginTop: columnOffset }]}>
                {filteredProducts
                  .filter((_, idx) => idx % 2 !== 0)
                  .map((p) => (
                    <View
                      key={p.id}
                      style={[styles.gridItem, { width: itemWidth }]}
                    >
                      <ProductCard product={p} onPress={() => {}} />
                      <Button
                        title="Add to Cart"
                        onPress={() => addToCart(p.id)}
                        size="sm"
                        style={styles.addButton}
                        variant="ghost"
                      />
                    </View>
                  ))}
              </View>
            </View>
          </FrostedCard>
        </ScrollView>
        <ChatWidget usernames={chatUsernames} />
        {cartCount > 0 && (
          <BlurView intensity={50} tint="dark" style={styles.cartBar}>
            <View style={styles.cartInfo}>
              <ShoppingCart size={20} color={COLORS.white} />
              <Text style={styles.cartText}>{cartCount} items</Text>
            </View>
            <Button title="Checkout" onPress={() => {}} />
          </BlurView>
        )}
        <CreateProductModal
          visible={showCreateModal}
          businessId={business.id}
          onClose={() => setShowCreateModal(false)}
          onCreateProduct={async (data) => {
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
          businessId={business.id}
          onClose={() => setShowCategoryModal(false)}
        />
        <CreateBusinessPostModal
          visible={showCreatePostModal}
          onClose={() => setShowCreatePostModal(false)}
          onCreatePost={async (data) => {
            await BusinessService.createBusinessPost({
              ...data,
              businessId: business.id,
            });
            await refresh();
          }}
        />
        <FilterModal
          visible={filterVisible}
          categories={categories}
          selectedCategory={selectedCategory}
          sortOrder={sortOrder}
          onSelectCategory={setSelectedCategory}
          onSelectSort={setSortOrder}
          onClose={() => setFilterVisible(false)}
        />
        <EditBusinessImagesModal
          visible={showEditImages}
          businessId={business.id}
          currentLogo={business.logo}
          currentBanner={business.banner}
          onSaved={refresh}
          onClose={() => setShowEditImages(false)}
        />
        <ImagePreviewModal
          visible={previewLogo}
          imageUri={business.logo}
          onClose={() => setPreviewLogo(false)}
        />
        {isVendorOrAbove && (
          <BusinessBottomTabs
            showCreate={isOwner}
            onCreate={(type) => {
              if (type === 'category') setShowCategoryModal(true);
              else if (type === 'product') setShowCreateModal(true);
              else if (type === 'post') setShowCreatePostModal(true);
              else Alert.alert('Not implemented');
            }}
          />
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  content: { padding: SPACING.md, paddingBottom: SPACING.xxl + 60 },

  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  searchBarWrapper: { flex: 1 },
  filterButton: {
    marginLeft: SPACING.sm,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.primary[500],
  },

  categoryList: { paddingBottom: SPACING.md, paddingHorizontal: SPACING.md },
  categoryItem: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    marginRight: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryActive: {
    backgroundColor: COLORS.primary[500],
    borderColor: COLORS.primary[500],
  },
  categoryText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.neutral[600],
  },
  categoryTextActive: {
    color: COLORS.white,
  },

  productsCard: { marginBottom: SPACING.md },
  masonryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  column: { flex: 1 },
  gridItem: { marginBottom: SPACING.lg },
  addButton: {
    marginTop: SPACING.xs,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    shadowColor: COLORS.neutral[800],
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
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
  cartInfo: { flexDirection: 'row', alignItems: 'center' },
  cartText: {
    color: COLORS.white,
    marginLeft: SPACING.sm,
    fontFamily: 'Inter-Medium',
  },
});
