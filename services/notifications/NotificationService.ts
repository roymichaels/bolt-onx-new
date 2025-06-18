import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';
import { Notification } from '@/types';

export class NotificationService {
  static async create(userId: string, data: Omit<Notification, 'id' | 'isRead' | 'createdAt'>): Promise<Notification> {
    const id = generateId();
    const notification: Notification = {
      id,
      isRead: false,
      createdAt: new Date().toISOString(),
      ...data,
    };
    gun.get('onx_notifications').get(userId).get(id).put(notification);
    return notification;
  }

  static async getAll(userId: string): Promise<Notification[]> {
    return new Promise(resolve => {
      const results: Notification[] = [];
      gun.get('onx_notifications').get(userId).map().once((data, id) => {
        if (data) results.push({ ...data, id });
      });
      setTimeout(() => {
        resolve(results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
      }, 500);
    });
  }

  static async markAsRead(userId: string, notificationId: string): Promise<void> {
    gun.get('onx_notifications').get(userId).get(notificationId).get('isRead').put(true);
  }

  static async markAllAsRead(userId: string): Promise<void> {
    gun.get('onx_notifications').get(userId).map().once((data, id) => {
      if (data && !data.isRead) {
        gun.get('onx_notifications').get(userId).get(id).get('isRead').put(true);
      }
    });
  }
}
