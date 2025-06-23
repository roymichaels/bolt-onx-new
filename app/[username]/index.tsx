// app/[username]/index.tsx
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
import { useLocalSearchParams } from 'expo-router';
import { ShoppingCart, Plus, Filter } from 'lucide-react-native';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';

import FrostedCard from '@/components/ui/FrostedCard';
import StoriesList from '@/components/organisms/StoriesList';
import BannerList from '@/components/organisms/BannerList';
import CategoryList from '@/components/organisms/CategoryList';
import PostCarousel from '@/components/organisms/PostCarousel/PostCarousel';
import Button from '@/components/ui/Button';
import CreateProductWidget from '@/components/ui/CreateProductWidget';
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
import ProductDetailModal from '@/components/organisms/ProductDetailModal';
import CartModal, { CartItem } from '@/components/organisms/CartModal';

import { useBusiness } from '@/hooks/useBusiness';
import { useBusinessProducts } from '@/hooks/useBusinessProducts';
import { useBusinessCategories } from '@/hooks/useBusinessCategories';
import { useGlobalState } from '@/hooks/useGlobalState';
import CreateProductModal from '@/components/organisms/CreateProductModal';
import { BusinessService } from '@/services/business/BusinessService';
import { BusinessProduct } from '@/types/business';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { isVendorOrAbove } from '@/utils/roles';

const DEFAULT_GOLD = '#B99C5A';

export default function BusinessScreen() {
  // ── ALL HOOKS UP FRONT ────────────────────────────────────────
  const params = useLocalSearchParams<{
    username?: string;
    businessSlug?: string;
  }>();
  const id = (params.username || params.businessSlug) as string;

  const { business } = useBusiness(id);
  const { products, refresh, deleteProduct, updateProduct } =
  const { categories } = useBusinessCategories(id);
        const { width: screenWidth } = useWindowDimensions();
  const { currentUser } = useGlobalState();

  // Cart state
  const [cart, setCart] = useState<Record<string, number>>({});
  const cartCount = useMemo(
    () => Object.values(cart).reduce((a, b) => a + b, 0),
    [cart],
  );
  const cartTotal = useMemo(
    () =>
      Object.entries(cart).reduce((sum, [pid, qty]) => {
        const p = products.find((x) => x.id === pid);
        return sum + (p?.price || 0) * qty;
      }, 0),
    [cart, products],
  );

  // Search / filters
  const [search, setSearch] = useState('');
  const parentCategories = useMemo(
    () => categories.filter((c) => !c.parentId),
    [categories],
  );
  const [selectedMainCategory, setSelectedMainCategory] = useState<string>(
    parentCategories[0]?.id || '',
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortOrder, setSortOrder] = useState<SortOrder>('none');

  // UI state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [showCreateProductModal, setShowCreateProductModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showParentCategoryModal, setShowParentCategoryModal] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);
  const [showCartModal, setShowCartModal] = useState(false);
  const [showEditImages, setShowEditImages] = useState(false);
  const [showEditBranding, setShowEditBranding] = useState(false);
  const [previewLogo, setPreviewLogo] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [selectedProduct, setSelectedProduct] =
    useState<BusinessProduct | null>(null);
  const [showProductModal, setShowProductModal] = useState(false);

  // Derived
  const isOwner = currentUser?.username === business?.ownerId;
  const isVendorOrAboveFlag = isVendorOrAbove(currentUser?.role);
  const themeColor = business?.primaryColor || DEFAULT_GOLD;

  const CHECKOUT_BAR_HEIGHT = 44 + SPACING.md * 2; // Button height + padding
  const checkoutBottom = isVendorOrAboveFlag ? 60 : 0;
  const chatBottomOffset =
    checkoutBottom + (cartCount > 0 ? CHECKOUT_BAR_HEIGHT : 0);

  // Sync main category
  useEffect(() => {
    if (!selectedMainCategory && parentCategories.length) {
      setSelectedMainCategory(parentCategories[0].id);
    }
  }, [parentCategories, selectedMainCategory]);

  // Build sub‐categories
  const subCategories = useMemo(
    () => categories.filter((c) => c.parentId === selectedMainCategory),
    [categories, selectedMainCategory],
  );

  // Filter & sort
  const filteredProducts = useMemo(() => {
    let list = products;
    if (selectedCategory !== 'All') {
      list = list.filter((p) => p.categoryId === selectedCategory);
    } else if (subCategories.length) {
      const allowed = subCategories.map((c) => c.id);
      list = list.filter((p) => allowed.includes(p.categoryId || ''));
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q),
      );
    }
    if (sortOrder === 'priceAsc')
      list = [...list].sort((a, b) => a.price - b.price);
    if (sortOrder === 'priceDesc')
      list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, search, selectedCategory, sortOrder, subCategories]);

  const productData = useMemo(
    () =>
      isOwner
        ? ([{ id: '_add' } as any, ...filteredProducts] as (
            | BusinessProduct
            | any
          )[])
        : filteredProducts,
    [filteredProducts, isOwner],
  );
  // “+ Add product” card only for owner
  const productData = useMemo(() => {
    if (!isOwner) return filteredProducts;
    return [{ id: '_add' } as any, ...filteredProducts] as (
      | BusinessProduct
      | any
    )[];
  }, [filteredProducts, isOwner]);

  // Cart items
  const cartItems: CartItem[] = useMemo(
    () =>
      Object.entries(cart)
        .map(([pid, qty]) => {
          const p = products.find((x) => x.id === pid);
          return p
            ? { id: pid, name: p.name, price: p.price, quantity: qty }
            : null;
        })
        .filter((x): x is CartItem => !!x),
    [cart, products],
  );

  // Handlers
  const addToCart = (pid: string, qty: number = 1) =>
    setCart((prev) => ({ ...prev, [pid]: (prev[pid] || 0) + qty }));

  const removeFromCart = (pid: string, qty: number = 1) =>
    setCart((prev) => {
      const current = prev[pid] || 0;
      const newQty = current - qty;
      if (newQty <= 0) {
        const { [pid]: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [pid]: newQty };
    });

  const handleCreateProduct = async (data: Partial<BusinessProduct>) => {
    if (!business) return;
    try {
      await BusinessService.createBusinessProduct({
        ...data,
        businessId: business.id,
        businessSlug: business.slug,
      });
      await refresh();
      setShowCreateProductModal(false);
    } catch (err: any) {
      Alert.alert(
        i18n.t('general.error'),
        err.message || i18n.t('vendorDashboard.productAddFailed'),
      );
    }
  };

  // ── EARLY‐RETURN LOADING ───────────────────────────────────────
  if (!business) return null;

  // ── RENDER ────────────────────────────────────────────────────
  return (
    <LinearGradient
      colors={[COLORS.neutral[900], COLORS.neutral[800]]}
      style={styles.bg}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <GlobalHeader
          title={business.name}
          logoUri={business.logo}
          onSearch={setSearch}
          searchPlaceholder={i18n.t('Search products')}
          showDashboardButton={false}
          onLogoPreview={() => setPreviewLogo(true)}
          onLogoUpload={() => setShowEditImages(true)}
          onEditBranding={() => setShowEditBranding(true)}
        />

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <BannerList userId={business.ownerId} />
          <StoriesList userId={business.ownerId} />

          <CategoryList
            businessId={business.id}
            parentId={selectedMainCategory}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            onAddCategory={() => setShowCategoryModal(true)}
            ownerId={business.ownerId}
            themeColor={themeColor}
          />

          <FrostedCard style={styles.productsCard}>
            <FlatList
              data={productData}
              keyExtractor={(p) => p.id}
              numColumns={2}
              columnWrapperStyle={styles.row}
              renderItem={({ item }) =>
                item.id === '_add' ? (
                  <TouchableOpacity
                    style={styles.addProductCard}
                    onPress={() => setShowCreateProductModal(true)}
                  >
                    <Plus size={32} color={COLORS.neutral[400]} />
                    <Text style={styles.addProductText}>
                      {i18n.t('vendorDashboard.addProduct')}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.gridItem}>
                    <ProductCard
                      product={item}
                      onPress={() => {
                        setSelectedProduct(item);
                        setShowProductModal(true);
                      }}
                    />
                    <Button
                      title={i18n.t('businessScreen.addToCart')}
                      onPress={() => addToCart(item.id)}
                      size="sm"
                      style={styles.addButton}
                      variant="ghost"
                    />
                  )}
                  {item.id === '_add' ? (
                    <TouchableOpacity
                      style={styles.addProductCard}
                      onPress={() => setShowCreateProductModal(true)}
                    >
                      <Plus size={32} color={COLORS.neutral[400]} />
                      <Text style={styles.addProductText}>
                        {i18n.t('vendorDashboard.addProduct')}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <>
                      <ProductCard
                        product={item}
                        onPress={() => {
                          setSelectedProduct(item);
                          setShowProductModal(true);
                        }}
                      />
                    {cart[item.id] > 0 && (
                      <Button
                        title={i18n.t('businessScreen.removeFromCart')}
                        onPress={() => removeFromCart(item.id)}
                        size="sm"
                        style={styles.addButton}
                        variant="ghost"
                      />
                    )}
                  </View>
                )
              }
            />
          </FrostedCard>
        </ScrollView>

        <CreateProductWidget
          businessId={business.id}
          ownerId={business.ownerId}
          bottomOffset={chatBottomOffset}
          onCreatePress={() => setShowCreateProductModal(true)}
        />

        {cartCount > 0 && (
          <BlurView
            intensity={50}
            tint="dark"
            style={[styles.cartBar, { bottom: checkoutBottom }]}
          >
            <View style={styles.cartInfo}>
              <ShoppingCart size={20} color={COLORS.white} />
              <Text style={styles.cartText}>
                {cartCount} items – ${cartTotal.toFixed(2)}
              </Text>
            </View>
            <Button
              title={i18n.t('businessScreen.checkout')}
              onPress={() => setShowCartModal(true)}
            />
          </BlurView>
        )}

        {/* Modals */}
        <ProductDetailModal
          visible={showProductModal}
          product={selectedProduct}
          onClose={() => {
            setShowProductModal(false);
            setSelectedProduct(null);
          }}
          onAddToCart={(pid, qty) => addToCart(pid, qty)}
          canEdit={isOwner}
          onDelete={async (pid) => {
            await deleteProduct(pid);
            setShowProductModal(false);
            setSelectedProduct(null);
          }}
          onUpdate={async (pid, data) => {
            await updateProduct(pid, data);
          }}
        />

        <CartModal
          visible={showCartModal}
          items={cartItems}
          onClose={() => setShowCartModal(false)}
        />

        <CategoryBuilderModal
          visible={showCategoryModal}
          businessId={business.id}
          onClose={() => setShowCategoryModal(false)}
        />
        <CategoryBuilderModal
          visible={showParentCategoryModal}
          businessId={business.id}
          onClose={() => setShowParentCategoryModal(false)}
        />

        <CreateProductModal
          visible={showCreateProductModal}
          businessId={business.id}
          onClose={() => setShowCreateProductModal(false)}
          onCreateProduct={handleCreateProduct}
        />

        <BusinessInfoModal
          visible={showInfoModal}
          business={business}
          onClose={() => setShowInfoModal(false)}
        />
        {isVendorOrAboveFlag && <BusinessBottomTabs showCreate={isOwner} />}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  content: { padding: SPACING.md, paddingBottom: SPACING.xxl + 60 },
  productsCard: { marginBottom: SPACING.md },
  row: { flex: 1, justifyContent: 'space-between' },
  gridItem: {
    flex: 1,
    paddingHorizontal: SPACING.sm / 2,
    marginBottom: SPACING.lg,
  },
  addProductCard: {
    flex: 1,
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  addProductText: {
    marginTop: SPACING.sm,
    color: COLORS.neutral[300],
    fontFamily: 'Inter-Medium',
  },
  addButton: {
    marginTop: SPACING.xs,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  cartBar: {
    position: 'absolute',
    left: 0,
    right: 0,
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
