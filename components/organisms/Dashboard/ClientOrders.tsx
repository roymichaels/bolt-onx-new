import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';

interface Order {
  id: string;
  businessName: string;
  amount: number;
  status: string;
  createdAt: string;
}

export default function ClientOrders() {
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    const mock: Order[] = [];
    for (let i = 0; i < 5; i++) {
      mock.push({
        id: `order_${i + 1}`,
        businessName: `Business ${i + 1}`,
        amount: Math.floor(Math.random() * 200) + 20,
        status: ['pending', 'processing', 'completed'][Math.floor(Math.random() * 3)],
        createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
      });
    }
    setOrders(mock);
  }, []);

  const renderItem = ({ item }: { item: Order }) => (
    <View style={styles.orderItem}>
      <View style={styles.orderHeader}>
        <Text style={styles.orderNumber}>#{item.id}</Text>
        <Text style={styles.orderStatus}>{item.status}</Text>
      </View>
      <Text style={styles.orderBusiness}>{item.businessName}</Text>
      <View style={styles.orderFooter}>
        <Text style={styles.orderAmount}>${item.amount.toFixed(2)}</Text>
        <Text style={styles.orderDate}>{new Date(item.createdAt).toLocaleDateString()}</Text>
      </View>
    </View>
  );

  if (orders.length === 0) {
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyText}>No orders yet</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      data={orders}
      renderItem={renderItem}
      keyExtractor={(item) => item.id}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    padding: SPACING.md,
  },
  orderItem: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  orderNumber: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[600],
  },
  orderStatus: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    color: COLORS.primary[500],
    textTransform: 'capitalize',
  },
  orderBusiness: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  orderAmount: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
  },
  orderDate: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  emptyState: {
    padding: SPACING.lg,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
});
