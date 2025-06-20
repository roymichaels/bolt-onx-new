import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import SearchBar from '@/components/ui/SearchBar';
import BusinessList from '@/components/organisms/BusinessList/BusinessList';
import { useBusinesses } from '@/hooks/useBusiness';
import { useCrossPromotions } from '@/hooks/useCrossPromotions';
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from '@/utils/constants';
import { Business } from '@/types/business';

const GOLD = '#B99C5A';

export default function BusinessDiscoveryScreen() {
  const { businesses, loading } = useBusinesses();
  const { promotions } = useCrossPromotions();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const categories = useMemo(() => {
    const set = new Set<string>();
    businesses.forEach(b => set.add(b.category));
    return ['All', ...Array.from(set)];
  }, [businesses]);

  const filtered = useMemo(() => {
    const lower = search.toLowerCase();
    return businesses.filter(b => {
      const matchesQuery =
        !search ||
        b.name.toLowerCase().includes(lower) ||
        b.description.toLowerCase().includes(lower) ||
        b.tags.some(t => t.toLowerCase().includes(lower));
      const matchesCat = category === 'All' || b.category === category;
      return matchesQuery && matchesCat;
    });
  }, [businesses, search, category]);

  const handlePress = (biz: Business) => {
    router.push(`/${biz.slug}`);
  };

  const renderCategory = ({ item }: { item: string }) => (
    <TouchableOpacity
      style={[styles.categoryItem, category === item && styles.categoryActive]}
      onPress={() => setCategory(item)}
    >
      <Text style={[styles.categoryText, category === item && styles.categoryTextActive]}>
        {item}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <GlobalHeader title="Business Discovery" showSearch={false} />
      <View style={styles.searchContainer}>
        <SearchBar
          placeholder="Search businesses"
          value={search}
          onChangeText={setSearch}
        />
      </View>
      <FlatList
        data={categories}
        horizontal
        keyExtractor={c => c}
        renderItem={renderCategory}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryList}
      />
      {promotions.length > 0 && (
        <BusinessList
          businesses={promotions}
          loading={false}
          onBusinessPress={handlePress}
          onFollowPress={() => {}}
          title="Featured Businesses"
        />
      )}
      <BusinessList
        businesses={filtered}
        loading={loading}
        onBusinessPress={handlePress}
        onFollowPress={() => {}}
        title="All Businesses"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  searchContainer: {
    padding: SPACING.md,
  },
  categoryList: {
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
  },
  categoryItem: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: GOLD,
    backgroundColor: 'transparent',
    marginRight: SPACING.sm,
  },
  categoryActive: {
    backgroundColor: COLORS.neutral[100],
    borderColor: GOLD,
  },
  categoryText: {
    fontSize: FONT_SIZES.sm,
    color: GOLD,
  },
  categoryTextActive: {
    color: GOLD,
  },
});
