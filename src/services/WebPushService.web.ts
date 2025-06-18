export class WebPushService {
  static configure(_vapidPublicKey: string, _vapidPrivateKey: string, _contact: string): void {
    console.warn('WebPushService.configure: Web push is not supported in the web environment.');
  }

  static async sendNotification(_subscription: PushSubscription, _payload: any): Promise<void> {
    console.warn('WebPushService.sendNotification: Web push is not supported in the web environment.');
  }
}
