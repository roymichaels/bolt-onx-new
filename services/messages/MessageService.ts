import { gun } from '@/services/gun';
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
      gun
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
    gun.get('onx_pinned_messages').get(chatId).get(messageId).put(true);
  }

  static async unpinMessage(chatId: string, messageId: string): Promise<void> {
    gun.get('onx_pinned_messages').get(chatId).get(messageId).put(null);
  }

  static async isMessagePinned(chatId: string, messageId: string): Promise<boolean> {
    return new Promise(resolve => {
      gun.get('onx_pinned_messages').get(chatId).get(messageId).once(data => resolve(!!data));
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
      gun.get('onx_starred_messages').get(userId).get(messageId).once(data => resolve(!!data));
    });
  }

  // --- Reactions ---

  static async addReaction(messageId: string, userId: string, reaction: string): Promise<void> {
    gun.get('onx_message_reactions').get(messageId).get(reaction).get(userId).put(true);
  }

  static async removeReaction(messageId: string, userId: string, reaction: string): Promise<void> {
    gun.get('onx_message_reactions').get(messageId).get(reaction).get(userId).put(null as any);
  }

  static async getReactions(messageId: string): Promise<Record<string, string[]>> {
    return new Promise((resolve) => {
      const result: Record<string, string[]> = {};
      gun.get('onx_message_reactions').get(messageId).map().once((emojiData, emoji) => {
        if (emojiData) {
          const users: string[] = [];
          gun.get('onx_message_reactions').get(messageId).get(emoji).map().once((v, user) => {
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
      gun.get(path).get(chatKey).map().once((data, id) => {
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