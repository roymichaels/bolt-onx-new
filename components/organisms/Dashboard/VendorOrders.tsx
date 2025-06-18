import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatTimeAgo } from '@/utils/helpers';

interface Order {
  id: string;
  customerName: string;
  amount: number;
  status: string;
  createdAt: string;
  items: number;
}

export default function VendorOrders() {
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    const mock: Order[] = [];
    for (let i = 0; i < 5; i++) {
      mock.push({
        id: `order_${i + 1}`,
        customerName: `Customer ${i + 1}`,
        amount: Math.floor(Math.random() * 200) + 50,
        status: ['pending', 'processing', 'completed'][Math.floor(Math.random() * 3)],
        createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
        items: Math.floor(Math.random() * 5) + 1,
      });
    }
    setOrders(mock);
  }, []);

  const renderItem = ({ item }: { item: Order }) => (
    <View style={styles.orderItem}>
      <View style={styles.orderHeader}>
        <Text style={styles.orderStatus}>{item.status}</Text>
        <Text style={styles.orderTime}>{formatTimeAgo(item.createdAt)}</Text>
      </View>
      <View style={styles.orderDetails}>
        <View style={styles.orderInfo}>
          <Text style={styles.orderCustomer}>{item.customerName}</Text>
          <Text style={styles.orderItems}>{item.items} items</Text>
        </View>
        <Text style={styles.orderAmount}>${item.amount}</Text>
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
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
    paddingVertical: SPACING.sm,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  orderStatus: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    color: COLORS.primary[500],
    textTransform: 'capitalize',
  },
  orderTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  orderInfo: {
    flex: 1,
  },
  orderCustomer: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[600],
  },
  orderItems: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  orderAmount: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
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
