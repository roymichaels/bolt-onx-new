// components/organisms/CategoryBuilderModal.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import i18n from '@/i18n';
import { X, Trash2 } from 'lucide-react-native';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { BusinessCategory } from '@/types/business';
import { BusinessService } from '@/services/business/BusinessService';

export interface CategoryBuilderModalProps {
  visible: boolean;
  businessId?: string;
  parentId?: string; // if set, we manage *children* of this parent
  onClose: () => void;
  onCategoryAdded?: () => void; // a callback so parent screen can re-fetch its own list
}

export default function CategoryBuilderModal({
  visible,
  businessId,
  parentId,
  onClose,
  onCategoryAdded,
}: CategoryBuilderModalProps) {
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  // a reusable load function
  const loadCategories = useCallback(async () => {
    if (!businessId) return;
    try {
      const all = await BusinessService.getCategories(businessId);
      // filter for parents vs children
      const filtered = parentId
        ? all.filter((c) => c.parentId === parentId)
        : all.filter((c) => !c.parentId);
      // sort newest first
      filtered.sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime(),
      );
      setCategories(filtered);
    } catch (err: any) {
      Alert.alert(i18n.t('general.error'), err.message);
    }
  }, [businessId, parentId]);

  // load when modal opens or parentId changes
  useEffect(() => {
    if (visible) {
      loadCategories();
    }
  }, [visible, loadCategories]);

  const handleAdd = async () => {
    if (!businessId || !name.trim()) return;
    setLoading(true);
    try {
      await BusinessService.createCategory(
        businessId,
        name.trim(),
        parentId || undefined,
      );
      setName('');
      onCategoryAdded?.(); // tell the list outside to refresh
      await loadCategories(); // reload here too
    } catch (err: any) {
      Alert.alert(
        i18n.t('general.error'),
        err.message || i18n.t('categoryBuilderModal.createFailed'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!businessId) return;
    try {
      await BusinessService.deleteCategory(businessId, id);
      onCategoryAdded?.(); // let parent screen refresh
      await loadCategories(); // and reload our own list
    } catch (err: any) {
      Alert.alert(i18n.t('general.error'), err.message);
    }
  };

  const handleClose = () => {
    setName('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={handleClose}
      presentationStyle="pageSheet"
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose}>
            <X size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {parentId
              ? 'Manage Children Categories'
              : 'Manage Parent Categories'}
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inputGroup}>
            <Text style={styles.label}>New Category</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Category name"
              placeholderTextColor={COLORS.neutral[400]}
            />
            <Button
              title="Add"
              onPress={handleAdd}
              loading={loading}
              style={styles.addButton}
            />
          </View>

          {categories.map((cat) => (
            <View key={cat.id} style={styles.categoryItem}>
              <Text style={styles.categoryName}>{cat.name}</Text>
              <TouchableOpacity onPress={() => handleDelete(cat.id)}>
                <Trash2 size={18} color={COLORS.error} />
              </TouchableOpacity>
            </View>
          ))}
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
  inputGroup: { marginBottom: SPACING.md },
  label: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[500],
    marginBottom: SPACING.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    color: COLORS.neutral[600],
    backgroundColor: COLORS.white,
    marginBottom: SPACING.sm,
  },
  addButton: { alignSelf: 'flex-start' },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  categoryName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
  },
});
