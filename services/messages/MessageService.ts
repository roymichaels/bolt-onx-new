import { StorageService, STORAGE_KEYS } from '@/services/storage';
import { encrypt, decrypt } from '@/services/encryption';
import { orbitdbService } from '@/services/orbitdb';
import { generateId } from '@/utils/helpers';
import { LocationCoordinates } from '@/types/delivery';
import { ContactCard, Message } from '@/types';

export class MessageService {
  private static feeds: Record<string, any> = {};
  private static cache: Record<string, Message[]> = {};
  private static clearedStorage = false;

  private static async getFeed(chatId: string) {
    if (!this.feeds[chatId]) {
      const db = await orbitdbService.openFeed(`messages_${chatId}`);
      await db.load();
      const handler = () => this.handleReplication(chatId);
      db.events.on('replicated', handler);
      db.events.on('write', handler);
      db.events.on('ready', handler);
      this.feeds[chatId] = db;
    }
    return this.feeds[chatId];
  }

  private static async handleReplication(chatId: string) {
    const db = await this.getFeed(chatId);
    const entries = db.iterator({ limit: -1 }).collect();
    const msgs: Message[] = [];
    for (const e of entries) {
      const val = e.payload.value;
      if (val.encrypted && val.content && val.receiverId) {
        try {
          const priv: Uint8Array | undefined =
            (orbitdbService as any).orbitdb?.identity?.privateKey ||
            (orbitdbService as any).orbitdb?.identity?._identity?.keys
              ?.secretKey;
          if (priv) {
            const text = await decrypt(priv, val.content);
            msgs.push({ ...val, content: text, encrypted: undefined });
          } else {
            msgs.push(val);
          }
        } catch {
          msgs.push(val);
        }
      } else {
        msgs.push(val);
      }
    }
    this.cache[chatId] = msgs;
    if (!this.clearedStorage) {
      this.clearedStorage = true;
      try {
        await StorageService.remove(STORAGE_KEYS.MESSAGES_CACHE);
      } catch {}
    }
  }

  private static getReceiver(chatId: string, sender: string): string {
    const parts = chatId.split('_');
    return parts[0] === sender ? parts[1] : parts[0];
  }

  private static async getRecipientKey(
    username: string
  ): Promise<Uint8Array | null> {
    try {
      await orbitdbService.initialize();
      const orbit: any = (orbitdbService as any).orbitdb;
      const key = await orbit?.identity?.provider?.keystore?.getKey(username);
      return key?.publicKey || null;
    } catch {
      return null;
    }
  }

  private static async sendToFeed(
    chatId: string,
    sender: string,
    senderName: string,
    content: string,
    type: Message['type']
  ): Promise<void> {
    const db = await this.getFeed(chatId);
    const receiver = this.getReceiver(chatId, sender);
    const pub = await this.getRecipientKey(receiver);
    let payload = content;
    if (pub) {
      try {
        payload = await encrypt(pub, content);
      } catch {}
    }
    await db.add({
      id: generateId(),
      senderId: sender,
      receiverId: receiver,
      senderName,
      content: payload,
      encrypted: !!pub,
      timestamp: new Date().toISOString(),
      chatId,
      type,
    });
  }
  // --- Message Caching & Search ---

  static async cacheMessages(
    chatId: string,
    messages: Message[]
  ): Promise<void> {
    this.cache[chatId] = messages;
    if (!this.clearedStorage) {
      const stored =
        (await StorageService.get<Record<string, Message[]>>(
          STORAGE_KEYS.MESSAGES_CACHE
        )) || {};
      stored[chatId] = messages;
      await StorageService.set(STORAGE_KEYS.MESSAGES_CACHE, stored);
    }
  }

  static async searchMessages(query: string): Promise<Message[]> {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    const all = Object.values(this.cache).flat();
    return all.filter(
      (m) => m.content && m.content.toLowerCase().includes(term)
    );
  }

  static async setArchivedStatus(
    username: string,
    chatId: string,
    archived: boolean
  ): Promise<void> {
    // Data is handled through OrbitDB feeds
    return Promise.resolve();
  }

  // --- Send Messages ---

  static async sendLocationMessage(
    chatId: string,
    sender: string,
    senderName: string,
    location: LocationCoordinates
  ) {
    const text = JSON.stringify(location);
    return this.sendToFeed(chatId, sender, senderName, text, 'location');
  }

  static async sendContactMessage(
    chatId: string,
    sender: string,
    senderName: string,
    contact: ContactCard
  ) {
    const text = JSON.stringify(contact);
    return this.sendToFeed(chatId, sender, senderName, text, 'contact');
  }

  static async sendVoiceMessage(
    chatId: string,
    sender: string,
    senderName: string,
    audioUrl: string
  ) {
    return this.sendToFeed(chatId, sender, senderName, audioUrl, 'voice');
  }

  static async sendVideoMessage(
    chatId: string,
    sender: string,
    senderName: string,
    videoUrl: string
  ) {
    return this.sendToFeed(chatId, sender, senderName, videoUrl, 'video');
  }

  // --- Pin / Star Messages ---

  static async pinMessage(chatId: string, messageId: string): Promise<void> {}

  static async unpinMessage(chatId: string, messageId: string): Promise<void> {}

  static async isMessagePinned(
    chatId: string,
    messageId: string
  ): Promise<boolean> {
    return new Promise((resolve) => {});
  }

  static async starMessage(userId: string, messageId: string): Promise<void> {}

  static async unstarMessage(
    userId: string,
    messageId: string
  ): Promise<void> {}

  static async isMessageStarred(
    userId: string,
    messageId: string
  ): Promise<boolean> {
    return new Promise((resolve) => {});
  }

  // --- Reactions ---

  static async addReaction(
    messageId: string,
    userId: string,
    reaction: string
  ): Promise<void> {}

  static async removeReaction(
    messageId: string,
    userId: string,
    reaction: string
  ): Promise<void> {}

  static async getReactions(
    messageId: string
  ): Promise<Record<string, string[]>> {
    return Promise.resolve({});
  }

  // --- Threads ---

  static async getThread(
    chatKey: string,
    threadId: string,
    isGroup = false
  ): Promise<Message[]> {
    return Promise.resolve([]);
  }
}
