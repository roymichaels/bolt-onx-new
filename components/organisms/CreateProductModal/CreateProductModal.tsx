import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { X } from 'lucide-react-native';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { BusinessProduct } from '@/types/business';

interface CreateProductModalProps {
  visible: boolean;
  onClose: () => void;
  onCreateProduct: (data: Partial<BusinessProduct>) => Promise<void>;
}

export default function CreateProductModal({
  visible,
  onClose,
  onCreateProduct,
}: CreateProductModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
  });
  const [loading, setLoading] = useState(false);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Product name is required');
      return;
    }
    if (!formData.description.trim()) {
      Alert.alert('Error', 'Product description is required');
      return;
    }

    setLoading(true);
    try {
      await onCreateProduct({
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: parseFloat(formData.price) || 0,
        category: formData.category.trim() || 'other',
      });
      handleClose();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to create product');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({ name: '', description: '', price: '', category: '' });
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
          <Text style={styles.headerTitle}>Add Product</Text>
          <View style={{ width: 24 }} />
        </View>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Name *</Text>
            <TextInput
              style={styles.input}
              value={formData.name}
              onChangeText={v => handleInputChange('name', v)}
              placeholder="Product name"
              placeholderTextColor={COLORS.neutral[400]}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description *</Text>
            <TextInput
              style={[styles.input, { height: 100 }]}
              value={formData.description}
              onChangeText={v => handleInputChange('description', v)}
              multiline
              placeholder="Product description"
              placeholderTextColor={COLORS.neutral[400]}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Price</Text>
            <TextInput
              style={styles.input}
              value={formData.price}
              onChangeText={v => handleInputChange('price', v)}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={COLORS.neutral[400]}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Category</Text>
            <TextInput
              style={styles.input}
              value={formData.category}
              onChangeText={v => handleInputChange('category', v)}
              placeholder="Category"
              placeholderTextColor={COLORS.neutral[400]}
            />
          </View>
          <Button
            title="Create Product"
            onPress={handleSubmit}
            loading={loading}
            style={styles.submitButton}
          />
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
  },
  submitButton: { marginTop: SPACING.lg },
});
