import { StorageService, STORAGE_KEYS } from '@/services/storage';
import { databaseService } from '@/services/database/DatabaseService';
import { LocationCoordinates } from '@/types/delivery';
import { ContactCard, Message } from '@/types';

export class MessageService {
  // --- Message Caching & Search ---

  static async cacheMessages(chatId: string, messages: Message[]): Promise<void> {
    const cache =
      (await StorageService.get<Record<string, Message[]>>(STORAGE_KEYS.MESSAGES_CACHE)) || {};
    cache[chatId] = messages;
    await StorageService.set(STORAGE_KEYS.MESSAGES_CACHE, cache);
  }

  static async searchMessages(query: string): Promise<Message[]> {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    const cache =
      (await StorageService.get<Record<string, Message[]>>(STORAGE_KEYS.MESSAGES_CACHE)) || {};
    const all = Object.values(cache).flat();
    return all.filter((m) => m.content && m.content.toLowerCase().includes(term));
  }

  static async setArchivedStatus(
    username: string,
    chatId: string,
    archived: boolean,
  ): Promise<void> {
    return new Promise(resolve => {
        .get('onx_archived_chats')
        .get(username)
        .get(chatId)
        .put(archived, () => resolve());
    });
  }

  // --- Send Messages ---

  static async sendLocationMessage(
    chatId: string,
    sender: string,
    senderName: string,
    location: LocationCoordinates,
  ) {
    const text = JSON.stringify(location);
    return databaseService.sendMessage({
      text,
      sender,
      senderName,
      chatId,
      type: 'location',
    });
  }

  static async sendContactMessage(
    chatId: string,
    sender: string,
    senderName: string,
    contact: ContactCard,
  ) {
    const text = JSON.stringify(contact);
    return databaseService.sendMessage({
      text,
      sender,
      senderName,
      chatId,
      type: 'contact',
    });
  }

  static async sendVoiceMessage(
    chatId: string,
    sender: string,
    senderName: string,
    audioUrl: string,
  ) {
    return databaseService.sendMessage({
      text: audioUrl,
      sender,
      senderName,
      chatId,
      type: 'voice',
    });
  }

  static async sendVideoMessage(
    chatId: string,
    sender: string,
    senderName: string,
    videoUrl: string,
  ) {
    return databaseService.sendMessage({
      text: videoUrl,
      sender,
      senderName,
      chatId,
      type: 'video',
    });
  }

  // --- Pin / Star Messages ---

  static async pinMessage(chatId: string, messageId: string): Promise<void> {
  }

  static async unpinMessage(chatId: string, messageId: string): Promise<void> {
  }

  static async isMessagePinned(chatId: string, messageId: string): Promise<boolean> {
    return new Promise(resolve => {
    });
  }

  static async starMessage(userId: string, messageId: string): Promise<void> {
  }

  static async unstarMessage(userId: string, messageId: string): Promise<void> {
  }

  static async isMessageStarred(userId: string, messageId: string): Promise<boolean> {
    return new Promise(resolve => {
    });
  }

  // --- Reactions ---

  static async addReaction(messageId: string, userId: string, reaction: string): Promise<void> {
  }

  static async removeReaction(messageId: string, userId: string, reaction: string): Promise<void> {
  }

  static async getReactions(messageId: string): Promise<Record<string, string[]>> {
    return new Promise((resolve) => {
      const result: Record<string, string[]> = {};
        if (emojiData) {
          const users: string[] = [];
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

  // --- Threads ---

  static async getThread(chatKey: string, threadId: string, isGroup = false): Promise<Message[]> {
    return new Promise((resolve) => {
      const messages: Message[] = [];
      const path = isGroup ? 'onx_group_messages' : 'onx_chats';
        if (
          data &&
          (id === threadId ||
            data.threadId === threadId ||
            data.replyTo === threadId)
        ) {
          messages.push({ ...(data as any), id } as Message);
        }
      });
      setTimeout(() => {
        resolve(
          messages.sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
        );
      }, 100);
    });
  }
}