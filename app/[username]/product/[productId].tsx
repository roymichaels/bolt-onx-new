// app/[username]/product/[productId].tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ArrowLeft, Plus, Minus } from 'lucide-react-native';
import { BusinessService } from '@/services/business/BusinessService';
import { BusinessProduct, BusinessReview } from '@/types/business';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import PostCarousel from '@/components/organisms/PostCarousel/PostCarousel';
import Button from '@/components/ui/Button';
import ProductCard from '@/components/organisms/ProductCard/ProductCard';
import { useBusinessProducts } from '@/hooks/useBusinessProducts';
import { useBusiness } from '@/hooks/useBusiness';
import i18n from '@/i18n';
import BusinessInfoModal from '@/components/ui/BusinessInfoModal';

export default function ProductDetailScreen() {
  const { username: id, productId } = useLocalSearchParams<{
    username: string;
    productId: string;
  }>();

  const [product, setProduct] = useState<BusinessProduct | null>(null);
  const [realId, setRealId] = useState<string | null>(null);
  const [reviews, setReviews] = useState<BusinessReview[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { products: allProducts } = useBusinessProducts(id);
  const { business } = useBusiness(id);
  const [showInfoModal, setShowInfoModal] = useState(false);

  // figure out the real business ID from username/slug
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    BusinessService.getBusiness(id)
      .then((b) => {
        if (b) setRealId(b.id);
        else {
          setError(i18n.t('productScreen.notFound'));
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  // fetch the actual product + its reviews
  useEffect(() => {
    if (!realId || !productId) return;
    setLoading(true);
    setError(null);

    BusinessService.getBusinessProduct(realId, productId)
      .then((p) => {
        if (p) setProduct(p);
        else setError(i18n.t('productScreen.notFound'));
      })
      .catch(() => {
        setError(i18n.t('productScreen.loadFailed'));
      })
      .finally(() => setLoading(false));

    BusinessService.getBusinessReviews(realId).then(setReviews);
  }, [realId, productId]);

  // ── Loading state
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={COLORS.primary[500]} />
        </View>
      </SafeAreaView>
    );
  }

  // ── Error / not-found state
  if (!product) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>
            {error || i18n.t('productScreen.notFound')}
          </Text>
          <Button
            title={i18n.t('general.back')}
            onPress={() => router.back()}
            variant="outline"
          />
        </View>
      </SafeAreaView>
    );
  }

  // ── At this point TypeScript knows `product` is non-null ──
  return (
    <SafeAreaView style={styles.container}>
      <GlobalHeader
        title={product.name}
        showSearch={false}
        showDashboardButton={false}
        logoUri={business?.logo}
        onInfoPress={() => setShowInfoModal(true)}
      />

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <ArrowLeft size={24} color={COLORS.neutral[600]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{product.name}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {product.images?.length ? (
          <PostCarousel images={product.images} />
        ) : null}

        <View style={styles.info}>
          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.price}>
            {i18n.t('productScreen.price')}: ${product.price.toFixed(2)}
          </Text>
          <Text style={styles.description}>
            {i18n.t('productScreen.description')}: {product.description}
          </Text>

          <View style={styles.qtyRow}>
            <TouchableOpacity
              style={styles.qtyButton}
              onPress={() => setQuantity((q) => Math.max(1, q - 1))}
            >
              <Minus size={16} color={COLORS.neutral[600]} />
            </TouchableOpacity>

            <Text style={styles.qtyText}>{quantity}</Text>

            <TouchableOpacity
              style={styles.qtyButton}
              onPress={() => setQuantity((q) => q + 1)}
            >
              <Plus size={16} color={COLORS.neutral[600]} />
            </TouchableOpacity>

            <Button
              title={i18n.t('productScreen.addToCart')}
              onPress={() => Alert.alert(i18n.t('productScreen.addedToCart'))}
              style={styles.cartButton}
              size="sm"
            />
          </View>
        </View>

        {allProducts.filter((p) => p.id !== product.id).length > 0 && (
          <View style={styles.relatedSection}>
            <Text style={styles.sectionTitle}>
              {i18n.t('productScreen.related')}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {allProducts
                .filter((p) => p.id !== product.id)
                .slice(0, 5)
                .map((p) => (
                  <View key={p.id} style={styles.relatedItem}>
                    <ProductCard
                      product={p}
                      onPress={() => router.push(`/${id}/product/${p.id}`)}
                    />
                  </View>
                ))}
            </ScrollView>
          </View>
        )}

        {reviews.length > 0 && (
          <View style={styles.reviewsSection}>
            <Text style={styles.sectionTitle}>
              {i18n.t('productScreen.reviews')}
            </Text>
            {reviews.slice(0, 3).map((rev) => (
              <View key={rev.id} style={styles.reviewItem}>
                <Text style={styles.reviewTitle}>{rev.title}</Text>
                <Text style={styles.reviewContent}>{rev.content}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <BusinessInfoModal
        visible={showInfoModal}
        business={business!}
        onClose={() => setShowInfoModal(false)}
        onEdit={() => Alert.alert(i18n.t('businessScreen.editInfo'))}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.neutral[100] },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[800],
  },
  backButton: { padding: SPACING.sm },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  headerSpacer: { width: 40 },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  errorText: {
    marginBottom: SPACING.lg,
    fontSize: FONT_SIZES.lg,
    fontWeight: '500',
    color: COLORS.neutral[600],
  },

  info: { padding: SPACING.lg },
  name: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
  },
  price: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '500',
    color: COLORS.neutral[500],
    marginBottom: SPACING.md,
  },
  description: {
    fontSize: FONT_SIZES.md,
    color: COLORS.neutral[500],
  },

  qtyRow: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.md },
  qtyButton: {
    width: 32,
    height: 32,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.neutral[200],
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: SPACING.xs,
  },
  qtyText: {
    minWidth: 24,
    textAlign: 'center',
    fontSize: FONT_SIZES.md,
    color: COLORS.neutral[600],
  },
  cartButton: { marginLeft: SPACING.md },

  relatedSection: { padding: SPACING.lg },
  relatedItem: { width: 160, marginRight: SPACING.md },
  sectionTitle: {
    marginBottom: SPACING.sm,
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.neutral[600],
  },

  reviewsSection: { padding: SPACING.lg },
  reviewItem: { marginBottom: SPACING.md },
  reviewTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  reviewContent: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.neutral[500],
  },
});
