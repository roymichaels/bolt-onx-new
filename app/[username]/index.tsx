import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  useWindowDimensions,
  Alert,
} from 'react-native';
import i18n from '@/i18n';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useLocalSearchParams, router } from 'expo-router';
import { ShoppingCart, Plus, Filter } from 'lucide-react-native';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';

import FrostedCard from '@/components/ui/FrostedCard';
import SliderBanner from '@/components/organisms/SliderBanner';
import StoriesList from '@/components/organisms/StoriesList';
import BannerList from '@/components/organisms/BannerList';
import PostCarousel from '@/components/organisms/PostCarousel/PostCarousel';
import Button from '@/components/ui/Button';
import ChatWidget from '@/components/ui/ChatWidget';
import ProductCard from '@/components/organisms/ProductCard/ProductCard';
import CategoryBuilderModal from '@/components/organisms/CategoryBuilderModal';
import BusinessBottomTabs from '@/components/ui/BusinessBottomTabs';
import CreateBusinessPostModal from '@/components/organisms/CreateBusinessPostModal';
import FilterModal, {
  SortOrder,
} from '@/components/organisms/FilterModal/FilterModal';
import EditBusinessImagesModal from '@/components/ui/EditBusinessImagesModal';
import EditBusinessBrandingModal from '@/components/ui/EditBusinessBrandingModal';
import ImagePreviewModal from '@/components/ui/ImagePreviewModal';
import BusinessInfoModal from '@/components/ui/BusinessInfoModal';
import ProductDetailModal from "@/components/organisms/ProductDetailModal";
import CartModal, { CartItem } from '@/components/organisms/CartModal';

import { useBusiness } from '@/hooks/useBusiness';
import { useBusinessProducts } from '@/hooks/useBusinessProducts';
import { useBusinessCategories } from '@/hooks/useBusinessCategories';
import { useGlobalState } from '@/hooks/useGlobalState';
import CreateProductModal from '@/components/organisms/CreateProductModal';
import { BusinessService } from '@/services/business/BusinessService';
import { BusinessProduct } from "@/types/business";
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { UserRole } from '@/types';
import { isVendorOrAbove } from '@/utils/roles';

const DEFAULT_GOLD = '#B99C5A';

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
  const cartTotal = useMemo(
    () =>
      Object.entries(cart).reduce((total, [pid, qty]) => {
        const product = products.find((p) => p.id === pid);
        return total + (product?.price || 0) * qty;
      }, 0),
    [cart, products]
  );
  const [search, setSearch] = useState('');
  const parentCategories = useMemo(
    () => categories.filter((c) => !c.parentId),
    [categories]
  );
  const [selectedMainCategory, setSelectedMainCategory] = useState(
    parentCategories[0]?.id
  );
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showParentCategoryModal, setShowParentCategoryModal] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);
  const [sortOrder, setSortOrder] = useState<SortOrder>('none');
  const [showCartModal, setShowCartModal] = useState(false);
  const [showEditImages, setShowEditImages] = useState(false);
  const [showEditBranding, setShowEditBranding] = useState(false);
  const [previewLogo, setPreviewLogo] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const { currentUser } = useGlobalState();
  const [selectedProduct, setSelectedProduct] = useState<BusinessProduct | null>(null);
  const [showProductModal, setShowProductModal] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const numColumns = 2;

  useEffect(() => {
    if (!selectedMainCategory && parentCategories.length > 0) {
      setSelectedMainCategory(parentCategories[0].id);
    }
  }, [parentCategories, selectedMainCategory]);

  const subCategories = useMemo(
    () => categories.filter((c) => c.parentId === selectedMainCategory),
    [categories, selectedMainCategory]
  );

  const addToCart = (pid: string) => {
    setCart((prev) => ({ ...prev, [pid]: (prev[pid] || 0) + 1 }));
  };

  const filteredProducts = useMemo(() => {
    let list = products;
    if (selectedCategory !== 'All') {
      list = list.filter((p) => p.categoryId === selectedCategory);
    } else if (selectedMainCategory) {
      const allowed = categories
        .filter((c) => c.parentId === selectedMainCategory)
        .map((c) => c.id);
      if (allowed.length > 0) {
        list = list.filter((p) => allowed.includes(p.categoryId || ''));
      }
    }
    const q = search.toLowerCase();
    list = q
      ? list.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q)
        )
      : list;

    if (sortOrder === 'priceAsc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortOrder === 'priceDesc') {
      list = [...list].sort((a, b) => b.price - a.price);
    }

    return list;
  }, [
    products,
    search,
    selectedCategory,
    sortOrder,
    selectedMainCategory,
    categories,
  ]);

  const cartItems: CartItem[] = useMemo(
    () =>
      Object.entries(cart)
        .map(([pid, qty]) => {
          const product = products.find((p) => p.id === pid);
          if (!product) return null;
          return {
            id: pid,
            name: product.name,
            price: product.price,
            quantity: qty,
          } as CartItem;
        })
        .filter(Boolean) as CartItem[],
    [cart, products]
  );

  const isOwner = currentUser?.username === business?.ownerId;
  const isVendorOrAboveFlag = isVendorOrAbove(currentUser?.role);

  const themeColor =
    business?.themeColor || business?.primaryColor || DEFAULT_GOLD;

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
          bannerUri={business.banner}
          onSearch={setSearch}
          searchPlaceholder="Search products"
          showDashboardButton={false}
          onInfoPress={() => setShowInfoModal(true)}
          onLogoPreview={() => setPreviewLogo(true)}
          onLogoUpload={() => setShowEditImages(true)}
          onEditBranding={() => setShowEditBranding(true)}
        />
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <BannerList userId={business.ownerId} />
                    <StoriesList userId={business.ownerId} />

          <PostCarousel
            images={business.banner ? [business.banner] : []}
            aspectRatio={16 / 9}
          />

          <PostCarousel images={business.banner ? [business.banner] : []} />
          <View style={styles.searchRow}>
            <TouchableOpacity
              style={[styles.filterButton, { backgroundColor: themeColor }]}
              onPress={() => setFilterVisible(true)}
            >
              <Filter size={20} color={COLORS.white} />
            </TouchableOpacity>
          </View>

          <View style={styles.mainCategoryContainer}>
            {isOwner && (
              <TouchableOpacity
                onPress={() => setShowParentCategoryModal(true)}
                activeOpacity={0.9}
                style={styles.mainCategoryWrapper}
              >
                <FrostedCard style={styles.mainCategoryCard}>
                  <Plus size={16} color={COLORS.neutral[200]} />
                </FrostedCard>
              </TouchableOpacity>
            )}
            {parentCategories.map((mc) => (
              <TouchableOpacity
                key={mc.id}
                onPress={() => {
                  setSelectedMainCategory(mc.id);
                  setSelectedCategory('All');
                }}
                activeOpacity={0.9}
                style={styles.mainCategoryWrapper}
              >
                <FrostedCard
                  style={[
                    styles.mainCategoryCard,
                    selectedMainCategory === mc.id && [
                      styles.mainCategoryCardActive,
                      { backgroundColor: themeColor, borderColor: themeColor },
                    ],
                  ]}
                >
                  <Text
                    style={[
                      styles.mainCategoryText,
                      selectedMainCategory === mc.id &&
                        styles.mainCategoryTextActive,
                    ]}
                  >
                    {mc.label}
                  </Text>
                </FrostedCard>
              </TouchableOpacity>
            ))}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryList}
          >
            {currentUser?.username === business.ownerId && (
              <TouchableOpacity
                style={[styles.categoryItem, { borderColor: themeColor }]}
                onPress={() => setShowCategoryModal(true)}
              >
                <Plus size={16} color={COLORS.white} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[
                styles.categoryItem,
                { borderColor: themeColor },
                selectedCategory === 'All' && [
                  styles.categoryActive,
                  { borderColor: themeColor },
                ],
              ]}
              onPress={() => setSelectedCategory('All')}
            >
              <Text
                style={[
                  styles.categoryText,
                  { color: themeColor },
                  selectedCategory === 'All' && [
                    styles.categoryTextActive,
                    { color: themeColor },
                  ],
                ]}
              >
                All
              </Text>
            </TouchableOpacity>
            {subCategories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryItem,
                  { borderColor: themeColor },
                  selectedCategory === cat.id && [
                    styles.categoryActive,
                    { borderColor: themeColor },
                  ],
                ]}
                onPress={() => setSelectedCategory(cat.id)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    { color: themeColor },
                    selectedCategory === cat.id && [
                      styles.categoryTextActive,
                      { color: themeColor },
                    ],
                  ]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <FrostedCard style={styles.productsCard}>
            <FlatList
              data={filteredProducts}
              keyExtractor={(item) => item.id}
              numColumns={numColumns}
              columnWrapperStyle={styles.row}
              renderItem={({ item }) => (
                <View style={styles.gridItem}>
                  <ProductCard
                    product={item}
                    onPress={() => { setSelectedProduct(item); setShowProductModal(true); }}
                  />
                  <Button
                    title={i18n.t('businessScreen.addToCart')}
                    onPress={() => addToCart(item.id)}
                    size="sm"
                    style={styles.addButton}
                    variant="ghost"
                  />
                </View>
              )}
            />
          </FrostedCard>
        </ScrollView>
        <ChatWidget
          businessId={business.id}
          ownerId={business.ownerId}
          bottomOffset={isVendorOrAboveFlag ? 60 : 0}
        />
        {cartCount > 0 && (
          <BlurView
            intensity={50}
            tint="dark"
            style={[styles.cartBar, { bottom: isVendorOrAboveFlag ? 60 : 0 }]}
          >
            <View style={styles.cartInfo}>
              <ShoppingCart size={20} color={COLORS.white} />
              <Text style={styles.cartText}>
                {cartCount} items - ${cartTotal.toFixed(2)}
              </Text>
            </View>
            <Button
              title={i18n.t('businessScreen.checkout')}
              onPress={() => setShowCartModal(true)}
            />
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
            });
            await refresh();
          }}
        />
        <CategoryBuilderModal
          visible={showCategoryModal}
          businessId={business.id}
          parentId={selectedMainCategory}
          onClose={() => setShowCategoryModal(false)}
        />
        <CategoryBuilderModal
          visible={showParentCategoryModal}
          businessId={business.id}
          onClose={() => setShowParentCategoryModal(false)}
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
          categories={subCategories}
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
        <EditBusinessBrandingModal
          visible={showEditBranding}
          businessId={business.id}
          currentPrimary={business.primaryColor}
          currentSecondary={business.secondaryColor}
          currentTheme={business.themeColor}
          onSaved={refresh}
          onClose={() => setShowEditBranding(false)}
        />
        <BusinessInfoModal
          visible={showInfoModal}
          business={business}
          onClose={() => setShowInfoModal(false)}
        />
        <ImagePreviewModal
          visible={previewLogo}
          imageUri={business.logo}
          onClose={() => setPreviewLogo(false)}
        />
        {selectedProduct && (
          <ProductDetailModal
            product={selectedProduct}
            visible={showProductModal}
            onClose={() => setShowProductModal(false)}
          />
        )}
        <CartModal
          visible={showCartModal}
          items={cartItems}
          onClose={() => setShowCartModal(false)}
        />
        {isVendorOrAboveFlag && (
          <BusinessBottomTabs
            showCreate={isOwner}
            onCreate={(type) => {
              if (type === 'category') setShowCategoryModal(true);
              else if (type === 'product') setShowCreateModal(true);
              else if (type === 'post') setShowCreatePostModal(true);
              else if (type === 'banner') setShowEditImages(true);
              else Alert.alert(i18n.t('general.notImplemented'));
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
  filterButton: {
    marginLeft: SPACING.sm,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.primary[500],
  },

  mainCategoryContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  mainCategoryWrapper: { marginRight: SPACING.sm },
  mainCategoryCard: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  mainCategoryCardActive: {
    backgroundColor: COLORS.primary[500],
    borderColor: COLORS.primary[500],
  },
  mainCategoryText: {
    color: COLORS.neutral[200],
    fontFamily: 'Inter-Medium',
  },
  mainCategoryTextActive: {
    color: COLORS.white,
  },

  categoryList: { paddingBottom: SPACING.md, paddingHorizontal: SPACING.md },
  categoryItem: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: DEFAULT_GOLD,
    marginRight: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryActive: {
    backgroundColor: COLORS.neutral[100],
    borderColor: DEFAULT_GOLD,
  },
  categoryText: {
    fontSize: FONT_SIZES.sm,
    color: DEFAULT_GOLD,
  },
  categoryTextActive: {
    color: DEFAULT_GOLD,
  },

  productsCard: { marginBottom: SPACING.md },
  row: {
    flex: 1,
    justifyContent: 'space-between',
  },
  gridItem: {
    flex: 1,
    paddingHorizontal: SPACING.sm / 2,
    marginBottom: SPACING.lg,
  },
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
    bottom: 60,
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
