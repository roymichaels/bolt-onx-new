import { gun } from '@/services/gun';
import { Order } from '@/types/order';

export class OrdersService {
  static async getUserOrders(userId: string): Promise<Order[]> {
    return new Promise((resolve) => {
      const orders: Order[] = [];
      gun
        .get('onx_user_orders')
        .get(userId)
        .map()
        .once((data, id) => {
          if (data) {
            orders.push({
              ...data,
              id,
            } as Order);
          }
        });

      setTimeout(() => {
        resolve(
          orders.sort(
            (a, b) =>
              new Date(b.createdAt).getTime() -
              new Date(a.createdAt).getTime(),
          ),
        );
      }, 500);
    });
  }
}
