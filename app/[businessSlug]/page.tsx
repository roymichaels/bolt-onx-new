import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Business } from '@/types/business';
import { BusinessService } from '@/services/business/BusinessService';
import { TenantService } from '@/services/tenant/TenantService';
import { COLORS } from '@/utils/constants';

export default function BusinessRoute() {
  const { businessSlug } = useLocalSearchParams<{ businessSlug: string }>();
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!businessSlug) return;

    const tenant = TenantService.resolve(businessSlug as string);
    if (tenant) {
      TenantService.setCurrentTenantId(tenant.id);
    }

    BusinessService.getBusiness(businessSlug as string)
      .then((biz) => {
        if (!biz) {
          router.replace('/+not-found');
          return;
        }
        setBusiness(biz);
      })
      .finally(() => setLoading(false));
  }, [businessSlug]);

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary[500]} />
      </SafeAreaView>
    );
  }

  if (!business) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        {business.logo ? (
          <Image source={{ uri: business.logo }} style={styles.logo} />
        ) : null}
        <Text style={styles.title}>{business.name}</Text>
      </View>
      {/* Business content would go here */}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
    padding: 16,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[50],
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    color: COLORS.neutral[600],
    fontFamily: 'Inter-Bold',
  },
  logo: {
    width: 96,
    height: 96,
    borderRadius: 48,
    marginBottom: 12,
  },
});
