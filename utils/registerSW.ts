export async function registerSW(username?: string, businessSlug?: string) {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  try {
    const swPath = businessSlug
      ? `/sw.js?slug=${businessSlug}`
      : '/sw.js';
    const scope = businessSlug ? `/${businessSlug}/` : undefined;
    const reg = await navigator.serviceWorker.register(swPath, { scope });
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      try {
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true });
      } catch (err) {
        console.warn('SW: Push subscription failed', err);
      }
    }
    if (sub && username) {
      const { PushNotificationService } = await import('@/services/notifications/PushNotificationService');
      await PushNotificationService.saveSubscription(username, sub.toJSON());
    }
    if (username) {
      reg.active?.postMessage({ type: 'subscribe', username });
    }
  } catch (err) {
    console.error('SW registration failed', err);
  }
}
