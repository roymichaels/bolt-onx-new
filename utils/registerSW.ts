export async function registerSW(username: string) {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  try {
    const reg = await navigator.serviceWorker.register('/sw.js');
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      try {
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true });
      } catch (err) {
        console.warn('SW: Push subscription failed', err);
      }
    }
    if (sub) {
      const { PushNotificationService } = await import('@/services/notifications/PushNotificationService');
      await PushNotificationService.saveSubscription(username, sub.toJSON());
    }
    reg.active?.postMessage({ type: 'subscribe', username });
  } catch (err) {
    console.error('SW registration failed', err);
  }
}
