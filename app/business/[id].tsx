import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Box, Star, Phone, Clock, Info } from 'lucide-react-native';

import Button from '@/components/ui/Button';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import Avatar from '@/components/ui/Avatar';
import { useBusiness } from '@/hooks/useBusiness';
import { useBusinessProducts } from '@/hooks/useBusinessProducts';
import {
  COLORS,
  SPACING,
  FONT_SIZES,
  BORDER_RADIUS,
  SHADOWS,
} from '@/utils/constants';

export default function BusinessProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { business } = useBusiness(id);
  const { products } = useBusinessProducts(id);
  const [search, setSearch] = useState('');
  const featured = search
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.description.toLowerCase().includes(search.toLowerCase()),
      )
    : products.slice(0, 4);
  const [modal, setModal] = useState<string | null>(null);

  const categories = [
    {
      id: 'all',
      title: 'All Products',
      colors: ['#3b82f6', '#06b6d4'] as const,
      icon: Box,
    },
    {
      id: 'new',
      title: 'New Arrivals',
      colors: ['#f97316', '#fdba74'] as const,
      icon: Star,
    },
    {
      id: 'reviews',
      title: 'Reviews',
      colors: ['#facc15', '#fcd34d'] as const,
      icon: Star,
    },
    {
      id: 'contact',
      title: 'Contact Info',
      colors: ['#3b82f6', '#06b6d4'] as const,
      icon: Phone,
    },
    {
      id: 'hours',
      title: 'Business Hours',
      colors: ['#f97316', '#fdba74'] as const,
      icon: Clock,
    },
    {
      id: 'about',
      title: 'About Us',
      colors: ['#a855f7', '#c084fc'] as const,
      icon: Info,
    },
  ];

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <GlobalHeader
        title={business?.name}
        logoUri={business?.logo}
        onInfoPress={() => setModal('info')}
        onSearch={setSearch}
        searchPlaceholder="Search products"
      />
      <View style={styles.header}>
        {business?.logo && (
          <Avatar source={business.logo} size="sm" style={styles.logo} />
        )}
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.infoButton}
            onPress={() => setModal('info')}
          >
            <Avatar source={business?.ownerId} size="sm" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionTitle}>Featured Products</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {featured.map((p) => (
            <View style={styles.featureCard} key={p.id}>
              {p.images && p.images[0] ? (
                <Image
                  source={{ uri: p.images[0] }}
                  style={styles.productImage}
                />
              ) : (
                <View style={styles.imagePlaceholder} />
              )}
              <Text style={styles.productName}>{p.name}</Text>
              <Text style={styles.productDesc} numberOfLines={2}>
                {p.description}
              </Text>
              <Button title="View" onPress={() => {}} size="sm" />
            </View>
          ))}
        </ScrollView>

        <Text style={[styles.sectionTitle, { marginTop: SPACING.lg }]}>
          Browse Categories
        </Text>
        <View style={styles.categoryGrid}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={styles.categoryWrapper}
              onPress={() => setModal(cat.id)}
              activeOpacity={0.9}
            >
              <LinearGradient colors={cat.colors} style={styles.categoryCard}>
                <cat.icon size={28} color={COLORS.white} />
                <Text style={styles.categoryTitle}>{cat.title}</Text>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {categories.map((cat) => (
        <Modal
          key={cat.id}
          visible={modal === cat.id}
          animationType="slide"
          onRequestClose={() => setModal(null)}
        >
          <SafeAreaView style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{cat.title}</Text>
              <Button
                title="Close"
                onPress={() => setModal(null)}
                variant="outline"
              />
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              <Text style={styles.placeholderText}>
                Content for {cat.title}
              </Text>
            </ScrollView>
          </SafeAreaView>
        </Modal>
      ))}
      <Modal
        visible={modal === 'info'}
        animationType="slide"
        onRequestClose={() => setModal(null)}
      >
        <SafeAreaView style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Business Info</Text>
            <Button
              title="Close"
              onPress={() => setModal(null)}
              variant="outline"
            />
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={styles.placeholderText}>{business?.description}</Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
  },
  logo: {
    marginRight: SPACING.sm,
  },
  headerRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoButton: {
    marginLeft: SPACING.sm,
  },
  content: {
    padding: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
  },
  featureCard: {
    width: 200,
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginRight: SPACING.md,
    ...SHADOWS.sm,
  },
  productImage: {
    width: '100%',
    height: 100,
    borderRadius: BORDER_RADIUS.md,
  },
  imagePlaceholder: {
    width: '100%',
    height: 100,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.neutral[200],
  },
  productName: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
  },
  productDesc: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.neutral[500],
    marginVertical: SPACING.xs,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryWrapper: {
    width: '48%',
    marginBottom: SPACING.md,
  },
  categoryCard: {
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    height: 120,
    ...SHADOWS.sm,
  },
  categoryTitle: {
    color: COLORS.white,
    fontFamily: 'Inter-Medium',
    marginTop: SPACING.sm,
    textAlign: 'center',
  },
  modalContent: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderColor: COLORS.neutral[100],
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
  },
  modalBody: {
    padding: SPACING.md,
  },
  placeholderText: {
    color: COLORS.neutral[600],
    fontSize: FONT_SIZES.md,
  },
});
