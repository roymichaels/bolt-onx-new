import { ENV } from '@/config/environment';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function registerSW(username?: string, businessSlug?: string) {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  try {
    const swPath = businessSlug ? `/sw.js?slug=${businessSlug}` : '/sw.js';
    const scope = businessSlug ? `/${businessSlug}/` : undefined;
    const reg = await navigator.serviceWorker.register(swPath, { scope });
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      if (!ENV.WEB_PUSH_PUBLIC_KEY) {
        console.warn(
          'SW: WEB_PUSH_PUBLIC_KEY not set, skipping push subscription',
        );
        return;
      }
      try {
        const applicationServerKey = urlBase64ToUint8Array(
          ENV.WEB_PUSH_PUBLIC_KEY,
        );
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        });
      } catch (err) {
        console.warn('SW: Push subscription failed', err);
      }
    }
    if (sub && username) {
      const { PushNotificationService } = await import(
        '@/services/notifications/PushNotificationService'
      );
      await PushNotificationService.saveSubscription(username, sub.toJSON());
    }
    if (username) {
      reg.active?.postMessage({ type: 'subscribe', username });
    }
  } catch (err) {
    console.error('SW registration failed', err);
  }
}
