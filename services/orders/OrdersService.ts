import { gun } from '@/services/gun';
import { Order } from '@/types/order';
import { TenantService } from '@/services/tenant/TenantService';

export class OrdersService {
  static async getUserOrders(userId: string): Promise<Order[]> {
    return new Promise((resolve) => {
      const orders: Order[] = [];
      gun
        .get(TenantService.dbKey('user_orders'))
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

  static async getBusinessOrders(businessSlug: string): Promise<Order[]> {
    return new Promise((resolve) => {
      const orders: Order[] = [];
      gun
        .get(TenantService.businessKey(businessSlug, 'orders'))
        .map()
        .once((data, id) => {
          if (data) {
            orders.push({ ...(data as Order), id });
          }
        });

      setTimeout(() => {
        resolve(
          orders.sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
        );
      }, 500);
    });
  }
}

