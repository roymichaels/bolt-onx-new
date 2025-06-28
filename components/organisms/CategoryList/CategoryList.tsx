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
import { useGlobalState } from '@/hooks/useGlobalState';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { isAdminOrAbove } from '@/utils/helpers';
import { UserRole } from '@/types';
import { BusinessCategory } from '@/types/business';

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
  const [cats, setCats] = useState<BusinessCategory[]>([]);
  const { currentUser } = useGlobalState();

  useEffect(() => {
    if (!businessId) return;
    BusinessService.getCategories(businessId).then((data) =>
      setCats(
        data.sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime(),
        ),
      ),
    );
  }, [businessId]);

  const isParentRow = !parentId;
  const rowCats = useMemo(
    () =>
      isParentRow
        ? cats.filter((c) => !c.parentId)
        : cats.filter((c) => c.parentId === parentId),
    [cats, parentId, isParentRow],
  );

  const canAdd = !!currentUser && currentUser.username === ownerId;

  const bgDefault = isParentRow ? COLORS.neutral[900] : themeColor;
  const txtDefault = isParentRow ? themeColor : COLORS.neutral[900];

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
      >
        {canAdd && (
          <TouchableOpacity
            onPress={onAddCategory}
            style={[
              styles.pill,
              { backgroundColor: bgDefault, borderColor: themeColor },
            ]}
          >
            <Plus size={16} color={txtDefault} />
            <Text style={[styles.text, { color: txtDefault }]}>Add</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={() => onSelectCategory('All')}
          style={[
            styles.pill,
            { backgroundColor: bgDefault, borderColor: themeColor },
            selectedCategory === 'All' && styles.active,
          ]}
        >
          <Text
            style={[
              styles.text,
              { color: txtDefault },
              selectedCategory === 'All' && styles.activeText,
            ]}
          >
            All
          </Text>
        </TouchableOpacity>

        {rowCats.map((c) => (
          <TouchableOpacity
            key={c.id}
            onPress={() => onSelectCategory(c.id)}
            style={[
              styles.pill,
              { backgroundColor: bgDefault, borderColor: themeColor },
              selectedCategory === c.id && styles.active,
            ]}
          >
            <Text
              style={[
                styles.text,
                { color: txtDefault },
                selectedCategory === c.id && styles.activeText,
              ]}
            >
              {c.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: SPACING.md },
  list: { paddingHorizontal: SPACING.md, alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    marginRight: SPACING.sm,
  },
  text: {
    marginLeft: SPACING.xs,
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
  },
  active: {
    opacity: 0.8,
  },
  activeText: {
    fontWeight: '700',
  },
});
