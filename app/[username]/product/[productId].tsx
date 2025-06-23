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
  // Start in loading state to avoid showing the "Product not found" message
  // before the product data has been fetched
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { products: allProducts } = useBusinessProducts(id);
  const { business } = useBusiness(id);
  const [showInfoModal, setShowInfoModal] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    BusinessService.getBusiness(id).then((b) => {
      if (b) {
        setRealId(b.id);
      } else {
        setError('Product not found');
        setLoading(false);
      }
    });
  }, [id]);

  useEffect(() => {
    if (!realId || !productId) return;
    setLoading(true);
    setError(null);
    BusinessService.getBusinessProduct(realId, productId)
      .then((p) => {
        setProduct(p);
        if (!p) {
          setError('Product not found');
        }
      })
      .catch(() => {
        setError('Failed to load product');
        setProduct(null);
      })
      .finally(() => setLoading(false));
    BusinessService.getBusinessReviews(realId).then(setReviews);
  }, [realId, productId]);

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

  if (!product && !loading) {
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
          <Text style={styles.errorText}>{error || 'Product not found'}</Text>
          <Button
            title={i18n.t('general.back')}
            onPress={() => router.back()}
            variant="outline"
          />
        </View>
      </SafeAreaView>
    );
  }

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
        {product.images && product.images.length > 0 && (
          <PostCarousel images={product.images} />
        )}
        <View style={styles.info}>
          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.price}>
            {i18n.t('productScreen.price')}: $
            {Number(product.price ?? 0).toFixed(2)}
          </Text>
          <Text style={styles.description}>
            {i18n.t('productScreen.description')}: {product.description}
          </Text>
          <View style={styles.qtyRow}>
            <TouchableOpacity
              style={styles.qtyButton}
              onPress={() => setQuantity(Math.max(1, quantity - 1))}
            >
              <Minus size={16} color={COLORS.neutral[600]} />
            </TouchableOpacity>
            <Text style={styles.qtyText}>{quantity}</Text>
            <TouchableOpacity
              style={styles.qtyButton}
              onPress={() => setQuantity(quantity + 1)}
            >
              <Plus size={16} color={COLORS.neutral[600]} />
            </TouchableOpacity>
            <Button
              title="Add to Cart"
              onPress={() => alert('Added to cart')}
              style={styles.cartButton}
              size="sm"
            />
          </View>
        </View>
        {allProducts.filter((p) => p.id !== product.id).length > 0 && (
          <View style={styles.relatedSection}>
            <Text style={styles.sectionTitle}>Related Products</Text>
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
            <Text style={styles.sectionTitle}>Reviews</Text>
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
        business={business}
        onClose={() => setShowInfoModal(false)}
        onEdit={() => Alert.alert('Edit info pressed')}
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
  info: {
    padding: SPACING.lg,
  },
  name: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
  },
  price: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[500],
    marginBottom: SPACING.md,
  },
  description: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  qtyButton: {
    width: 32,
    height: 32,
    borderRadius: BORDER_RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.neutral[200],
    marginHorizontal: SPACING.xs,
  },
  qtyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.neutral[600],
    minWidth: 24,
    textAlign: 'center',
  },
  cartButton: { marginLeft: SPACING.md },
  relatedSection: { padding: SPACING.lg },
  relatedItem: { width: 160, marginRight: SPACING.md },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
  },
  reviewsSection: { padding: SPACING.lg },
  reviewItem: { marginBottom: SPACING.md },
  reviewTitle: {
    fontFamily: 'Inter-Medium',
    fontSize: FONT_SIZES.md,
    color: COLORS.neutral[600],
  },
  reviewContent: {
    fontFamily: 'Inter-Regular',
    fontSize: FONT_SIZES.sm,
    color: COLORS.neutral[500],
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  errorText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginBottom: SPACING.lg,
  },
});
