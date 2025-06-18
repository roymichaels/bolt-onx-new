import { gun } from '@/services/gun';

export class PushNotificationService {
  static async saveSubscription(username: string, sub: any): Promise<void> {
    gun.get('onx_push_subscriptions').get(username).put(sub);
  }

  static async removeSubscription(username: string): Promise<void> {
    gun.get('onx_push_subscriptions').get(username).put(null);
  }
}
