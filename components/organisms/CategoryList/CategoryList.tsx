import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
} from 'react-native';
import { Plus } from 'lucide-react-native';
import { BusinessService } from '@/services/business/BusinessService';
import { BusinessCategory } from '@/types/business';
import { useGlobalState } from '@/hooks/useGlobalState';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { isAdminOrAbove } from '@/utils/helpers';
import { UserRole } from '@/types';

interface CategoryListProps {
  businessId: string;
  parentId?: string;
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
  onAddCategory?: () => void;
  ownerId?: string;
  themeColor?: string;
}

export default function CategoryList({
  businessId,
  parentId,
  selectedCategory,
  onSelectCategory,
  onAddCategory,
  ownerId,
  themeColor = '#B99C5A',
}: CategoryListProps) {
  const [categories, setCategories] = useState<BusinessCategory[]>([]);

  useEffect(() => {
    if (!businessId) return;
    BusinessService.getCategories(businessId).then((data) =>
      setCategories(
        data.sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime(),
        ),
      ),
    );
  }, [businessId]);
  const { currentUser } = useGlobalState();

  const subCategories = useMemo(
    () =>
      parentId
        ? categories.filter((c) => c.parentId === parentId)
        : categories.filter((c) => !c.parentId),
    [categories, parentId],
  );

  const canAdd =
    !!currentUser &&
    (currentUser.username === ownerId ||
      isAdminOrAbove(currentUser.role as UserRole));

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryList}
      >
        {canAdd && (
          <TouchableOpacity
            style={[styles.categoryItem, styles.addCategoryItem, { borderColor: themeColor }]}
            onPress={onAddCategory}
          >
            <Plus size={16} color={themeColor} />
            <Text style={[styles.addCategoryText, { color: themeColor }]}>Add Category</Text>

          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[
            styles.categoryItem,
            { borderColor: themeColor },
            selectedCategory === 'All' && [
              styles.categoryActive,
              { borderColor: themeColor },
            ],
          ]}
          onPress={() => onSelectCategory('All')}
        >
          <Text
            style={[
              styles.categoryText,
              { color: themeColor },
              selectedCategory === 'All' && [
                styles.categoryTextActive,
                { color: themeColor },
              ],
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
        {subCategories.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            style={[
              styles.categoryItem,
              { borderColor: themeColor },
              selectedCategory === cat.id && [
                styles.categoryActive,
                { borderColor: themeColor },
              ],
            ]}
            onPress={() => onSelectCategory(cat.id)}
          >
            <Text
              style={[
                styles.categoryText,
                { color: themeColor },
                selectedCategory === cat.id && [
                  styles.categoryTextActive,
                  { color: themeColor },
                ],
              ]}
            >
              {cat.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { paddingBottom: SPACING.md },
  categoryList: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.md },
  categoryItem: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: 'transparent',
    borderWidth: 1,
    marginRight: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCategoryItem: {
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  addCategoryButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.neutral[200],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  addCategoryText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[300],
  },
  categoryActive: {
    backgroundColor: COLORS.neutral[100],
  },
  categoryText: {
    fontSize: FONT_SIZES.sm,
  },
  categoryTextActive: {},
});
