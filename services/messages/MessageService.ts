import { gun } from '@/services/gun';

export class MessageService {
  static async pinMessage(chatId: string, messageId: string): Promise<void> {
    gun.get('onx_pinned_messages').get(chatId).get(messageId).put(true);
  }

  static async unpinMessage(chatId: string, messageId: string): Promise<void> {
    gun.get('onx_pinned_messages').get(chatId).get(messageId).put(null);
  }

  static async isMessagePinned(chatId: string, messageId: string): Promise<boolean> {
    return new Promise(resolve => {
      gun
        .get('onx_pinned_messages')
        .get(chatId)
        .get(messageId)
        .once(data => resolve(!!data));
    });
  }

  static async starMessage(userId: string, messageId: string): Promise<void> {
    gun.get('onx_starred_messages').get(userId).get(messageId).put(true);
  }

  static async unstarMessage(userId: string, messageId: string): Promise<void> {
    gun.get('onx_starred_messages').get(userId).get(messageId).put(null);
  }

  static async isMessageStarred(userId: string, messageId: string): Promise<boolean> {
    return new Promise(resolve => {
      gun
        .get('onx_starred_messages')
        .get(userId)
        .get(messageId)
        .once(data => resolve(!!data));
    });
  }
}
