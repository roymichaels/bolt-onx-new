import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';
import { Notification } from '@/types';
import { PushNotificationService } from '@/services/notifications/PushNotificationService';
import { ENV } from '@/config/environment';
import { isFeatureEnabled } from '@/config/features';
import { loggingService } from '@/services/logging/LoggingService';
import { eventEmitter } from '@/utils';
import { BusinessService } from '@/services/business/BusinessService';

export class NotificationService {
  static async create(userId: string, data: Omit<Notification, 'id' | 'isRead' | 'createdAt'>): Promise<Notification | null> {
    const exists = await this.findByTypeAndRelatedId(userId, data.type, data.relatedId);
    if (exists) {
      return null;
    }
    const id = generateId();
    const notification: Notification = {
      id,
      isRead: false,
      createdAt: new Date().toISOString(),
      ...data,
    };
    gun.get('onx_notifications').get(userId).get(id).put(notification);

    eventEmitter.emit('notificationCreated', notification);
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

  static async findByTypeAndRelatedId(userId: string, type: string, relatedId?: string): Promise<Notification | null> {
    const all = await this.getAll(userId);
    return all.find(n => n.type === type && n.relatedId === relatedId) || null;
  }

  static async sendPushNotification(
    username: string,
    payload: { title: string; body: string },
    applicationServerKey: string
  ): Promise<void> {
    if (!isFeatureEnabled('NOTIFICATIONS.PUSH_NOTIFICATIONS')) {
      return;
    }
    if (typeof window !== 'undefined') {
      return;
    }

    const { WebPushService } = await import('@/src/services/WebPushService');
    const subscription = await PushNotificationService.subscribe(
      username,
      applicationServerKey
    );
    if (subscription) {
      await WebPushService.sendNotification(subscription as any, payload);
    }
  }

  static onNotificationCreated(handler: (n: Notification) => void): () => void {
    return eventEmitter.on('notificationCreated', handler);
  }

  static registerEventListeners(): void {
    if (!isFeatureEnabled('NOTIFICATIONS.PUSH_NOTIFICATIONS')) return;
    const key = ENV.WEB_PUSH_PUBLIC_KEY;

    eventEmitter.on('postCreated', post => {
      if (isFeatureEnabled('NOTIFICATIONS.PUSH_NOTIFICATIONS')) {
        NotificationService.sendPushNotification(
          post.userId,
          {
            title: 'New Post',
            body: post.content,
          },
          key
        );
      }
    });

    eventEmitter.on('commentCreated', comment => {
      if (isFeatureEnabled('NOTIFICATIONS.PUSH_NOTIFICATIONS')) {
        NotificationService.sendPushNotification(
          comment.userId,
          {
            title: 'New Comment',
            body: comment.content,
          },
          key
        );
      }
    });

    eventEmitter.on('kycStatusUpdated', data => {
      if (isFeatureEnabled('NOTIFICATIONS.PUSH_NOTIFICATIONS')) {
        NotificationService.sendPushNotification(
          data.userId,
          {
            title: 'KYC Status Updated',
            body: `Your KYC status is now ${data.status}`,
          },
          key
        );
      }
    });

    eventEmitter.on('businessFollowed', async ({ businessId, userId }) => {
      const biz = await BusinessService.getBusiness(businessId);
      if (biz?.ownerId && biz.ownerId !== userId) {
        NotificationService.sendPushNotification(biz.ownerId, {
          title: 'New Follower',
          body: `${userId} followed your business`,
        }, key);
      }
    });

    eventEmitter.on('businessProductCreated', async product => {
      const biz = await BusinessService.getBusiness(product.businessId);
      if (biz?.ownerId) {
        NotificationService.sendPushNotification(biz.ownerId, {
          title: 'New Product',
          body: product.name,
        }, key);
      }
    });
  }
}

NotificationService.registerEventListeners();
