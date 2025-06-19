import { gun } from '@/services/gun';
import { isFeatureEnabled } from '@/config/features';

export class PushNotificationService {
  static async requestPermission(): Promise<NotificationPermission> {
    if (!isFeatureEnabled('NOTIFICATIONS.PUSH_NOTIFICATIONS')) {
      return 'denied';
    }
    if (typeof Notification === 'undefined') {
      return 'denied';
    }
    if (Notification.permission === 'granted') {
      return 'granted';
    }
    return Notification.requestPermission();
  }

  static async subscribe(
    username: string,
    applicationServerKey: string
  ): Promise<PushSubscription | null> {
    if (!isFeatureEnabled('NOTIFICATIONS.PUSH_NOTIFICATIONS')) {
      return null;
    }
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      !navigator.serviceWorker
    ) {
      return null;
    }

    const permission = await this.requestPermission();
    if (permission !== 'granted') {
      return null;
    }

    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      const convertedKey = this.urlBase64ToUint8Array(applicationServerKey);
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedKey,
      });
    }

    gun
      .get('onx_push_subscriptions')
      .get(username)
      .put(subscription.toJSON());

    return subscription;
  }

  static async saveSubscription(username: string, sub: any): Promise<void> {
    if (!isFeatureEnabled('NOTIFICATIONS.PUSH_NOTIFICATIONS')) {
      return;
    }
    gun.get('onx_push_subscriptions').get(username).put(sub);
  }

  static async removeSubscription(username: string): Promise<void> {
    if (!isFeatureEnabled('NOTIFICATIONS.PUSH_NOTIFICATIONS')) {
      return;
    }
    gun.get('onx_push_subscriptions').get(username).put(null);
  }

  private static urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    const rawData = atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }
}
