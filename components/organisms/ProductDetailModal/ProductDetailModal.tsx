import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
} from 'react-native';
import { X, Plus, Minus, Pencil, Trash, Check } from 'lucide-react-native';
import { BusinessProduct } from '@/types/business';
import PostCarousel from '@/components/organisms/PostCarousel/PostCarousel';
import Button from '@/components/ui/Button';
import i18n from '@/i18n';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';

interface ProductDetailModalProps {
  product: BusinessProduct | null;
  visible: boolean;
  onClose: () => void;
  onAddToCart?: (productId: string, quantity: number) => void;
  canEdit?: boolean;
  onDelete?: (productId: string) => void;
  onUpdate?: (productId: string, data: Partial<BusinessProduct>) => void;
}

export default function ProductDetailModal({
  product,
  visible,
  onClose,
  onAddToCart,
  canEdit = false,
  onDelete,
  onUpdate,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
  });

  const handleCancelEdit = () => {
    if (product) {
      setFormData({
        name: product.name,
        description: product.description,
        price: String(product.price ?? ''),
      });
    }
    setEditing(false);
  };

  const handleSave = () => {
    if (product) {
      onUpdate?.(product.id, {
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.price) || 0,
      });
    }
    setEditing(false);
  };

  useEffect(() => {
    if (product && visible) {
      setFormData({
        name: product.name,
        description: product.description,
        price: String(product.price ?? ''),
      });
      setEditing(false);
    }
  }, [product, visible]);

  if (!product) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={editing ? () => setEditing(false) : onClose}
              style={styles.closeButton}
            >
              <X
                size={24}
                color={editing ? COLORS.neutral[600] : COLORS.neutral[300]}
              />
            </TouchableOpacity>
            {editing ? (
              <TouchableOpacity
                onPress={() => setEditing(false)}
                style={styles.closeButton}
              >
                <X size={24} color={COLORS.neutral[600]} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <X size={24} color={COLORS.neutral[300]} />
              </TouchableOpacity>
            )}
            <Text style={styles.modalTitle}>
              {editing ? i18n.t('Edit Product') : product.name}
            </Text>
            {editing ? (
              <TouchableOpacity onPress={handleSave} style={styles.closeButton}>
                <Check size={24} color={COLORS.neutral[600]} />
              <TouchableOpacity
                onPress={() => {
                  if (product) onDelete?.(product.id);
                }}
                style={styles.closeButton}
              >
                <Trash size={24} color={COLORS.error} />
              </TouchableOpacity>
            ) : canEdit ? (
              <TouchableOpacity
                onPress={() => setEditing(true)}
                style={styles.closeButton}
              >
                <Pencil size={24} color={COLORS.neutral[600]} />
              </TouchableOpacity>
            ) : (
              <View style={styles.headerSpacer} />
            )}
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {product.images && product.images.length > 0 && (
              <PostCarousel images={product.images} resizeMode="contain" />
            )}

            <View style={styles.info}>
              {editing ? (
                <>
                  <TextInput
                    style={styles.input}
                    value={formData.name}
                    onChangeText={(v) => setFormData({ ...formData, name: v })}
                    placeholder="Name"
                    placeholderTextColor={COLORS.neutral[400]}
                  />
                  <TextInput
                    style={[styles.input, { height: 100 }]}
                    multiline
                    value={formData.description}
                    onChangeText={(v) =>
                      setFormData({ ...formData, description: v })
                    }
                    placeholder="Description"
                    placeholderTextColor={COLORS.neutral[400]}
                  />
                  <TextInput
                    style={styles.input}
                    value={formData.price}
                    onChangeText={(v) => setFormData({ ...formData, price: v })}
                    keyboardType="decimal-pad"
                    placeholder="Price"
                    placeholderTextColor={COLORS.neutral[400]}
                  />
                  <View style={styles.qtyRow}>
                    <Button
                      title={i18n.t('Cancel')}
                      onPress={handleCancelEdit}
                      variant="outline"
                      size="sm"
                      style={styles.actionButton}
                    />
                    <Button
                      title={i18n.t('Delete')}
                      onPress={() => {
                        if (product) onDelete?.(product.id);
                      }}
                      variant="outline"
                      size="sm"
                      style={[styles.actionButton, styles.dangerButton]}
                    />
                  </View>
                  <Button
                    title={i18n.t('Save')}
                    onPress={() => {
                      if (product)
                        onUpdate?.(product.id, {
                          name: formData.name,
                          description: formData.description,
                          price: parseFloat(formData.price) || 0,
                        });
                      setEditing(false);
                    }}
                    style={{ marginTop: SPACING.md }}
                  />
                </>
              ) : (
                <>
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
                      title={i18n.t('businessScreen.addToCart')}
                      onPress={() => {
                        if (product) {
                          onAddToCart?.(product.id, quantity);
                        }
                        setQuantity(1);
                        onClose();
                      }}
                      size="sm"
                      style={styles.cartButton}
                    />
                  </View>
                </>
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '95%',
    maxWidth: 600,
    maxHeight: '90%',
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    backgroundColor: COLORS.white,
  },
  closeButton: {
    padding: SPACING.xs,
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  headerSpacer: {
    width: 24,
    height: 24,
  },
  info: {
    padding: SPACING.lg,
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
  input: {
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
  },
  actionButton: {
    flex: 1,
  },
  dangerButton: {
    borderColor: COLORS.error,
  },
});
