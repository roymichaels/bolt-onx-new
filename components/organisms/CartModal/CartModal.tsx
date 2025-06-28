import React from 'react';
import {
  Modal,
  View,
  Text,
  FlatList,
  StyleSheet,
  DimensionValue,
  TouchableOpacity,
} from 'react-native';
import { X, Trash2 } from 'lucide-react-native';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface CartModalProps {
  visible: boolean;
  items: CartItem[];
  onClose: () => void;
  onRemoveItem?: (id: string) => void; // <— add this
}

export default function CartModal({
  visible,
  items,
  onClose,
  onRemoveItem,
}: CartModalProps) {
  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Your Cart</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <X size={20} color={COLORS.neutral[600]} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.itemRow}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemQty}>x{item.quantity}</Text>
                <Text style={styles.itemPrice}>
                  ${(item.price * item.quantity).toFixed(2)}
                </Text>
                {onRemoveItem && (
                  <TouchableOpacity
                    onPress={() => onRemoveItem(item.id)}
                    style={styles.removeButton}
                  >
                    <Trash2 size={16} color={COLORS.error} />
                  </TouchableOpacity>
                )}
              </View>
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListEmptyComponent={<Text style={styles.empty}>Cart is empty</Text>}
            style={styles.list}
          />
          <View style={styles.footer}>
            <Text style={styles.totalText}>Total:</Text>
            <Text style={styles.totalValue}>${total.toFixed(2)}</Text>
          </View>
          <Button title="Close" onPress={onClose} style={styles.closeBtn} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.black + '66',
  },
  container: {
    width: '90%' as DimensionValue,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
  },
  closeButton: {
    position: 'absolute',
    right: 0,
  },
  list: {
    maxHeight: 300,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
  },
  itemName: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.neutral[600],
  },
  itemQty: {
    marginHorizontal: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.neutral[500],
  },
  itemPrice: {
    fontSize: FONT_SIZES.md,
    color: COLORS.neutral[600],
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.neutral[200],
  },
  empty: {
    textAlign: 'center',
    paddingVertical: SPACING.md,
    color: COLORS.neutral[500],
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    marginBottom: SPACING.md,
  },
  totalText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[600],
  },
  totalValue: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
  },
  removeButton: {
    marginLeft: SPACING.sm,
  },
  closeBtn: { alignSelf: 'center', marginTop: SPACING.sm },
});
