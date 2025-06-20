import React, { useState, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useLocalSearchParams, router } from 'expo-router';
import {
  MapPin,
  Clock,
  ShoppingCart,
  Filter as FilterIcon,
  Plus,
  FolderPlus,
} from 'lucide-react-native';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';

import FrostedCard from '@/components/ui/FrostedCard';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import ChatWidget from '@/components/ui/ChatWidget';
import ProductCard from '@/components/organisms/ProductCard/ProductCard';
import SearchBar from '@/components/ui/SearchBar';
import FilterModal, {
  SortOrder,
} from '@/components/organisms/FilterModal/FilterModal';

import { useBusiness } from '@/hooks/useBusiness';
import { useBusinessProducts } from '@/hooks/useBusinessProducts';
import { useBusinessCategories } from '@/hooks/useBusinessCategories';
import { useGlobalState } from '@/hooks/useGlobalState';
import CreateProductModal from '@/components/organisms/CreateProductModal';
import CategoryBuilderModal from '@/components/organisms/CategoryBuilderModal';
import { BusinessService } from '@/services/business/BusinessService';
import { COLORS, SPACING, FONT_SIZES, BREAKPOINTS } from '@/utils/constants';

export default function BusinessScreen() {
  const params = useLocalSearchParams<{
    username?: string;
    businessSlug?: string;
  }>();
  const id = (params.username || params.businessSlug) as string | undefined;
  const { business, isFollowing, followBusiness } = useBusiness(id);
  const { products, loading, refresh } = useBusinessProducts(id);
  const { categories } = useBusinessCategories(id);
  const { width: screenWidth } = useWindowDimensions();
  const [cart, setCart] = useState<Record<string, number>>({});
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortOrder, setSortOrder] = useState<SortOrder>('none');
  const [showFilters, setShowFilters] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const { currentUser } = useGlobalState();
  const [productsOffset, setProductsOffset] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  const numColumns = screenWidth >= BREAKPOINTS.lg ? 3 : 2;
  const itemWidth = screenWidth / numColumns - SPACING.sm * 2;

  const addToCart = (pid: string) => {
    setCart((prev) => ({ ...prev, [pid]: (prev[pid] || 0) + 1 }));
  };

  const filteredProducts = useMemo(() => {
    const list =
      selectedCategory === 'All'
        ? products
        : products.filter((p) => p.categoryId === selectedCategory);
    const q = search.toLowerCase();
    const searched = q
      ? list.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            (
              categories
                .find((c) => c.id === p.categoryId)
                ?.name.toLowerCase() || ''
            ).includes(q),
        )
      : list;
    const sorted = [...searched];
    if (sortOrder === 'priceAsc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortOrder === 'priceDesc') {
      sorted.sort((a, b) => b.price - a.price);
    }
    return sorted;
  }, [products, search, selectedCategory, sortOrder, categories]);

  const chatUsernames = business?.chatRepresentatives?.length
    ? business.chatRepresentatives
    : business
      ? [business.ownerId]
      : [];

  if (!business) return null;

  return (
    <LinearGradient
      colors={[COLORS.neutral[900], COLORS.neutral[800]]}
      style={styles.bg}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <GlobalHeader
          title={business.name}
          showSearch={false}
          showDashboardButton={false}
        />
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Profile Card */}
          <FrostedCard style={styles.profileCard}>
            <View style={styles.profileTop}>
              <Avatar source={business.logo} name={business.name} size="xl" />
              <View style={styles.nameSection}>
                <Text style={styles.name}>{business.name}</Text>
                <Text style={styles.category}>{business.category}</Text>
              </View>
            </View>
            {business.description ? (
              <Text style={styles.bio}>{business.description}</Text>
            ) : null}
            <View style={styles.infoRow}>
              {business.address?.city && (
                <View style={styles.infoItem}>
                  <MapPin size={16} color={COLORS.neutral[300]} />
                  <Text style={styles.infoText}>{business.address.city}</Text>
                </View>
              )}
              {business.operatingHours && (
                <View style={styles.infoItem}>
                  <Clock size={16} color={COLORS.neutral[300]} />
                  <Text style={styles.infoText}>Hours</Text>
                </View>
              )}
            </View>
            <View style={styles.actionsRow}>
              <Button
                title={isFollowing ? 'Following' : 'Follow'}
                onPress={followBusiness}
                style={styles.cta}
                variant="ghost"
              />
              <Button
                title="Message"
                onPress={() => {}}
                style={styles.cta}
                variant="ghost"
              />
              <Button
                title="Catalog"
                onPress={() =>
                  scrollRef.current?.scrollTo({
                    y: productsOffset,
                    animated: true,
                  })
                }
                style={styles.cta}
                variant="ghost"
              />
            </View>
          </FrostedCard>

          {/* Products */}
          <FrostedCard
            style={styles.productsCard}
            onLayout={(e) => setProductsOffset(e.nativeEvent.layout.y)}
          >
            <View style={styles.productsHeader}>
              <Text style={styles.sectionTitle}>Products</Text>
              <TouchableOpacity onPress={() => setShowFilters(true)}>
                <FilterIcon size={20} color={COLORS.neutral[300]} />
              </TouchableOpacity>
            </View>
            <SearchBar
              placeholder="Search products"
              value={search}
              onChangeText={setSearch}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryList}
            >
              {['All', ...categories.map((c) => c.id)].map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.categoryItem,
                    selectedCategory === cat && styles.categoryActive,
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
                      ? 'All'
                      : categories.find((c) => c.id === cat)?.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={styles.grid}>
              {filteredProducts.map((p) => (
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
          </FrostedCard>
          {currentUser?.username === business.ownerId && (
            <>
              <TouchableOpacity
                style={styles.floatingCategoryButton}
                onPress={() => setShowCategoryModal(true)}
              >
                <FolderPlus size={24} color={COLORS.white} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.floatingAddButton}
                onPress={() => setShowCreateModal(true)}
              >
                <Plus size={24} color={COLORS.white} />
              </TouchableOpacity>
            </>
          )}

          {/* Reviews Section */}
          {business.reviewsCount > 0 && (
            <FrostedCard style={styles.reviewsCard}>
              <Text style={styles.sectionTitle}>
                Reviews ({business.reviewsCount})
              </Text>
            </FrostedCard>
          )}

          {/* Updates Section */}
          {business.postsCount > 0 && (
            <FrostedCard style={styles.updatesCard}>
              <Text style={styles.sectionTitle}>Updates</Text>
            </FrostedCard>
          )}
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
        <FilterModal
          visible={showFilters}
          categories={categories}
          selectedCategory={selectedCategory}
          sortOrder={sortOrder}
          onSelectCategory={setSelectedCategory}
          onSelectSort={setSortOrder}
          onClose={() => setShowFilters(false)}
        />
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
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  content: { padding: SPACING.md, paddingBottom: SPACING.xxl },

  profileCard: { marginBottom: SPACING.md },
  profileTop: { flexDirection: 'row', alignItems: 'center' },
  nameSection: { marginLeft: SPACING.md },
  name: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[50],
  },
  category: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  bio: {
    marginTop: SPACING.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },

  infoRow: { flexDirection: 'row', marginTop: SPACING.sm },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  infoText: {
    marginLeft: SPACING.xs,
    color: COLORS.neutral[300],
    fontFamily: 'Inter-Regular',
  },

  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: SPACING.md,
  },
  cta: {
    flex: 1,
    marginHorizontal: SPACING.xs,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    shadowColor: COLORS.neutral[800],
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },

  productsCard: { marginBottom: SPACING.md },
  productsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: FONT_SIZES.lg,
    color: COLORS.neutral[50],
  },
  categoryList: {
    flexDirection: 'row',
    paddingVertical: SPACING.sm,
  },
  categoryItem: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridItem: {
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
  floatingAddButton: {
    position: 'absolute',
    left: SPACING.lg,
    bottom: SPACING.lg,
    backgroundColor: COLORS.primary[500],
    borderRadius: BORDER_RADIUS.full,
    padding: SPACING.md,
  },
  floatingCategoryButton: {
    position: 'absolute',
    left: SPACING.lg,
    bottom: SPACING.lg * 4,
    backgroundColor: COLORS.secondary[500],
    borderRadius: BORDER_RADIUS.full,
    padding: SPACING.md,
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

  reviewsCard: { marginBottom: SPACING.md },
  updatesCard: { marginBottom: SPACING.md },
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
