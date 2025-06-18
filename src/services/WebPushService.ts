import webpush, { PushSubscription } from 'web-push';

export class WebPushService {
  static configure(vapidPublicKey: string, vapidPrivateKey: string, contact: string): void {
    webpush.setVapidDetails(contact, vapidPublicKey, vapidPrivateKey);
  }

  static async sendNotification(subscription: PushSubscription, payload: any): Promise<void> {
    await webpush.sendNotification(subscription, JSON.stringify(payload));
  }
}
