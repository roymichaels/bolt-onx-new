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
import { ShoppingCart, Plus } from 'lucide-react-native';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';

import FrostedCard from '@/components/ui/FrostedCard';
import SliderBanner from '@/components/organisms/SliderBanner';
import Button from '@/components/ui/Button';
import ChatWidget from '@/components/ui/ChatWidget';
import ProductCard from '@/components/organisms/ProductCard/ProductCard';
import SearchBar from '@/components/ui/SearchBar';
import { useBusiness } from '@/hooks/useBusiness';
import { useBusinessProducts } from '@/hooks/useBusinessProducts';
import { useGlobalState } from '@/hooks/useGlobalState';
import CreateProductModal from '@/components/organisms/CreateProductModal';
import { BusinessService } from '@/services/business/BusinessService';
import { COLORS, SPACING, FONT_SIZES, BREAKPOINTS } from '@/utils/constants';

export default function BusinessScreen() {
  const params = useLocalSearchParams<{ username?: string; businessSlug?: string }>();
  const id = (params.username || params.businessSlug) as string | undefined;
  const { business } = useBusiness(id);
  const { products, refresh } = useBusinessProducts(id);
  const { width: screenWidth } = useWindowDimensions();
  const [cart, setCart] = useState<Record<string, number>>({});
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const { currentUser } = useGlobalState();
  const [productsOffset, setProductsOffset] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  const numColumns = screenWidth >= BREAKPOINTS.lg ? 3 : 2;
  const itemWidth = screenWidth / numColumns - SPACING.sm * 2;

  const addToCart = (pid: string) => {
    setCart((prev) => ({ ...prev, [pid]: (prev[pid] || 0) + 1 }));
  };

  const filteredProducts = useMemo(() => {
    const q = search.toLowerCase();
    return q
      ? products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q),
        )
      : products;
  }, [products, search]);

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
          logoUri={business.logo}
          showSearch={false}
          showDashboardButton={false}
        />
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >

          <SliderBanner images={business.banner ? [business.banner] : []} />
          <FrostedCard
            style={styles.productsCard}
            onLayout={(e) => setProductsOffset(e.nativeEvent.layout.y)}
          >
            <SearchBar
              placeholder="Search products"
              value={search}
              onChangeText={setSearch}
            />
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
            <TouchableOpacity
              style={styles.floatingAddButton}
              onPress={() => setShowCreateModal(true)}
            >
              <Plus size={24} color={COLORS.white} />
            </TouchableOpacity>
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
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  content: { padding: SPACING.md, paddingBottom: SPACING.xxl },

  productsCard: { marginBottom: SPACING.md },
  sectionTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: FONT_SIZES.lg,
    color: COLORS.neutral[50],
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
    right: SPACING.lg,
    bottom: SPACING.lg,
    backgroundColor: COLORS.primary[500],
    borderRadius: BORDER_RADIUS.full,
    padding: SPACING.md,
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
