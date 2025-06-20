import { gun } from '@/services/gun';
import { StorageService, STORAGE_KEYS } from '@/services/storage';
import type { DatabaseMessage } from '@/services/database/DatabaseService';

export class MessageService {
  static async cacheMessages(chatId: string, messages: DatabaseMessage[]): Promise<void> {
    const cache =
      (await StorageService.get<Record<string, DatabaseMessage[]>>(STORAGE_KEYS.MESSAGES_CACHE)) || {};
    cache[chatId] = messages;
    await StorageService.set(STORAGE_KEYS.MESSAGES_CACHE, cache);
  }

  static async searchMessages(query: string): Promise<DatabaseMessage[]> {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    const cache =
      (await StorageService.get<Record<string, DatabaseMessage[]>>(STORAGE_KEYS.MESSAGES_CACHE)) || {};
    const all = Object.values(cache).flat();
    return all.filter(m => m.text && m.text.toLowerCase().includes(term));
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
}
