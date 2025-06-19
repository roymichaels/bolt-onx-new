import React, { useState } from 'react';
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
import { MapPin, Clock, ShoppingCart } from 'lucide-react-native';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';

import FrostedCard from '@/components/ui/FrostedCard';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import ChatWidget from '@/components/ui/ChatWidget';
import ProductCard from '@/components/organisms/ProductCard/ProductCard';

import { useBusiness } from '@/hooks/useBusiness';
import { useBusinessProducts } from '@/hooks/useBusinessProducts';
import { COLORS, SPACING, FONT_SIZES, BREAKPOINTS } from '@/utils/constants';

export default function BusinessScreen() {
  const { username: id } = useLocalSearchParams<{ username: string }>();
  const { business, isFollowing, followBusiness } = useBusiness(id);
  const { products } = useBusinessProducts(id);
  const { width: screenWidth } = useWindowDimensions();
  const [cart, setCart] = useState<Record<string, number>>({});
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);

  const numColumns = screenWidth >= BREAKPOINTS.lg ? 3 : 2;
  const itemWidth = screenWidth / numColumns - SPACING.sm * 2;

  const addToCart = (pid: string) => {
    setCart((prev) => ({ ...prev, [pid]: (prev[pid] || 0) + 1 }));
  };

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
                onPress={() => router.push(`/${id}/catalog`)}
                style={styles.cta}
                variant="ghost"
              />
            </View>
          </FrostedCard>

          {/* Products */}
          <FrostedCard style={styles.productsCard}>
            <View style={styles.productsHeader}>
              <Text style={styles.sectionTitle}>Products</Text>
            </View>
            <View style={styles.grid}>
              {products.map((p) => (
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
  productsHeader: { marginBottom: SPACING.sm },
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
