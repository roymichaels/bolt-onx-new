import { useState, useEffect } from 'react';
import { Order } from '@/types/order';
import { OrdersService } from '@/services/orders/OrdersService';
import { useGlobalState } from './useGlobalState';

export function useOrders() {
  const { currentUser } = useGlobalState();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentUser) {
      loadOrders();
    }
  }, [currentUser]);

  const loadOrders = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const data = await OrdersService.getUserOrders(currentUser.username);
      setOrders(data);
    } catch (err) {
      console.error('useOrders: Error loading orders:', err);
    } finally {
      setLoading(false);
    }
  };

  return { orders, loading, refresh: loadOrders };
}
