import { gun } from '@/services/gun';
import { Message } from '@/types';

export class MessageService {
  static async addReaction(
    messageId: string,
    userId: string,
    reaction: string,
  ): Promise<void> {
    gun
      .get('onx_message_reactions')
      .get(messageId)
      .get(reaction)
      .get(userId)
      .put(true);
  }

  static async removeReaction(
    messageId: string,
    userId: string,
    reaction: string,
  ): Promise<void> {
    gun
      .get('onx_message_reactions')
      .get(messageId)
      .get(reaction)
      .get(userId)
      .put(null as any);
  }

  static async getReactions(
    messageId: string,
  ): Promise<Record<string, string[]>> {
    return new Promise((resolve) => {
      const result: Record<string, string[]> = {};
      gun
        .get('onx_message_reactions')
        .get(messageId)
        .map()
        .once((emojiData, emoji) => {
          if (emojiData) {
            const users: string[] = [];
            gun
              .get('onx_message_reactions')
              .get(messageId)
              .get(emoji)
              .map()
              .once((v, user) => {
                if (v) users.push(user);
              });
            setTimeout(() => {
              result[emoji] = users;
            }, 10);
          }
        });
      setTimeout(() => resolve(result), 100);
    });
  }

  static async getThread(
    chatKey: string,
    threadId: string,
    isGroup = false,
  ): Promise<Message[]> {
    return new Promise((resolve) => {
      const messages: Message[] = [];
      const path = isGroup ? 'onx_group_messages' : 'onx_chats';
      gun
        .get(path)
        .get(chatKey)
        .map()
        .once((data, id) => {
          if (data && (id === threadId || data.threadId === threadId || data.replyTo === threadId)) {
            messages.push({ ...(data as any), id } as Message);
          }
        });
      setTimeout(() => {
        resolve(messages.sort((a, b) => a.timestamp.localeCompare(b.timestamp)));
      }, 100);
    });
  }
}
