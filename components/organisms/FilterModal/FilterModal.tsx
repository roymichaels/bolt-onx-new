import React from 'react';
import { View, Text, Modal, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { X } from 'lucide-react-native';
import { BusinessCategory } from '@/types/business';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';

const GOLD = '#B99C5A';

export type SortOrder = 'none' | 'priceAsc' | 'priceDesc';

interface FilterModalProps {
  visible: boolean;
  categories: BusinessCategory[];
  selectedCategory: string;
  sortOrder: SortOrder;
  onSelectCategory: (id: string) => void;
  onSelectSort: (sort: SortOrder) => void;
  onClose: () => void;
}

export default function FilterModal({
  visible,
  categories,
  selectedCategory,
  sortOrder,
  onSelectCategory,
  onSelectSort,
  onClose,
}: FilterModalProps) {
  const handleSelect = (id: string) => {
    onSelectCategory(id);
    onClose();
  };

  const handleSort = (sort: SortOrder) => {
    onSelectSort(sort);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <X size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Filters</Text>
          <View style={{ width: 24 }} />
        </View>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionTitle}>Categories</Text>
          <View style={styles.chipsRow}>
            <TouchableOpacity
              style={[styles.chip, selectedCategory === 'All' && styles.chipActive]}
              onPress={() => handleSelect('All')}
            >
              <Text style={[styles.chipText, selectedCategory === 'All' && styles.chipTextActive]}>All</Text>
            </TouchableOpacity>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.chip, selectedCategory === cat.id && styles.chipActive]}
                onPress={() => handleSelect(cat.id)}
              >
                <Text style={[styles.chipText, selectedCategory === cat.id && styles.chipTextActive]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.sectionTitle, { marginTop: SPACING.lg }]}>Sort By</Text>
          <View style={styles.chipsRow}>
            <TouchableOpacity
              style={[styles.chip, sortOrder === 'none' && styles.chipActive]}
              onPress={() => handleSort('none')}
            >
              <Text style={[styles.chipText, sortOrder === 'none' && styles.chipTextActive]}>Default</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.chip, sortOrder === 'priceAsc' && styles.chipActive]}
              onPress={() => handleSort('priceAsc')}
            >
              <Text style={[styles.chipText, sortOrder === 'priceAsc' && styles.chipTextActive]}>Price ↑</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.chip, sortOrder === 'priceDesc' && styles.chipActive]}
              onPress={() => handleSort('priceDesc')}
            >
              <Text style={[styles.chipText, sortOrder === 'priceDesc' && styles.chipTextActive]}>Price ↓</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderColor: COLORS.neutral[100],
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
  },
  content: { padding: SPACING.md },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: GOLD,
    marginRight: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  chipActive: {
    backgroundColor: COLORS.neutral[100],
    borderColor: GOLD,
  },
  chipText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    color: GOLD,
  },
  chipTextActive: {
    color: GOLD,
  },
});
