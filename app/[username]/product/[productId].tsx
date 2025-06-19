import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { BusinessService } from '@/services/business/BusinessService';
import { BusinessProduct } from '@/types/business';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import i18n from '@/i18n';

export default function ProductDetailScreen() {
  const { username: id, productId } = useLocalSearchParams<{ username: string; productId: string }>();
  const [product, setProduct] = useState<BusinessProduct | null>(null);

  useEffect(() => {
    if (id && productId) {
      BusinessService.getBusinessProduct(id, productId).then(setProduct);
    }
  }, [id, productId]);

  if (!product) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      <GlobalHeader
        title={product.name}
        showSearch={false}
        showDashboardButton={false}
      />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color={COLORS.neutral[600]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{product.name}</Text>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false}>
        {product.images && product.images.length > 0 && (
          <Image source={{ uri: product.images[0] }} style={styles.image} />
        )}
        <View style={styles.info}>
          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.price}>
            {i18n.t('productScreen.price')}: ${product.price.toFixed(2)}
          </Text>
          <Text style={styles.description}>
            {i18n.t('productScreen.description')}: {product.description}
          </Text>
        </View>
      </ScrollView>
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
  image: {
    width: '100%',
    height: 300,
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
});
