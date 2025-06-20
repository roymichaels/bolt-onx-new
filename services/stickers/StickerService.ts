import * as FileSystem from 'expo-file-system';
import { StorageService, STORAGE_KEYS } from '@/services/storage';
import { loggingService } from '@/services/logging/LoggingService';

export interface Sticker {
  id: string;
  uri: string;
}

export interface StickerPack {
  id: string;
  name: string;
  stickers: Sticker[];
}

export interface RemoteStickerPack {
  id: string;
  name: string;
  stickers: { id: string; url: string }[];
}

class StickerService {
  private cacheDir = FileSystem.cacheDirectory + 'stickers';
  private packs: StickerPack[] = [];
  private initialized = false;

  async init() {
    if (this.initialized) return;
    try {
      await FileSystem.makeDirectoryAsync(this.cacheDir, { intermediates: true });
    } catch {}
    const stored = await StorageService.get<StickerPack[]>(STORAGE_KEYS.STICKER_PACKS);
    this.packs = stored || [];
    this.initialized = true;
  }

  async getPacks(): Promise<StickerPack[]> {
    await this.init();
    return this.packs;
  }

  async downloadPack(url: string): Promise<StickerPack> {
    await this.init();
    const res = await fetch(url);
    const meta = (await res.json()) as RemoteStickerPack;
    const packDir = `${this.cacheDir}/${meta.id}`;
    try {
      await FileSystem.makeDirectoryAsync(packDir, { intermediates: true });
    } catch {}
    const stickers: Sticker[] = [];
    for (const s of meta.stickers) {
      const dest = `${packDir}/${s.id}.png`;
      try {
        await FileSystem.downloadAsync(s.url, dest);
        stickers.push({ id: s.id, uri: dest });
      } catch (e) {
        loggingService.warn('StickerService: failed to download', s.url, e);
      }
    }
    const pack: StickerPack = { id: meta.id, name: meta.name, stickers };
    this.packs.push(pack);
    await StorageService.set(STORAGE_KEYS.STICKER_PACKS, this.packs);
    return pack;
  }

  async removePack(id: string): Promise<void> {
    await this.init();
    this.packs = this.packs.filter((p) => p.id !== id);
    await StorageService.set(STORAGE_KEYS.STICKER_PACKS, this.packs);
    await FileSystem.deleteAsync(`${this.cacheDir}/${id}`, { idempotent: true });
  }
}

export const stickerService = new StickerService();
export { StickerService };
