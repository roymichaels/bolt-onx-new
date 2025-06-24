import * as FileSystem from 'expo-file-system';
import { StorageService } from '@/services/storage';
import { loggingService } from '@/services/logging';

export interface PWATemplate {
  id: string;
  name: string;
  description?: string;
  previewImage?: string;
  downloadUrl: string;
}

const STORAGE_KEY = 'pwa_templates';
const TEMPLATES_URL = process.env.EXPO_PUBLIC_PWA_TEMPLATES_URL || '';

export class TemplateService {
  static async fetchTemplates(): Promise<PWATemplate[]> {
    if (!TEMPLATES_URL) return [];
    try {
      const res = await fetch(TEMPLATES_URL);
      const templates = (await res.json()) as PWATemplate[];
      await StorageService.set(STORAGE_KEY, templates);
      return templates;
    } catch (err) {
      loggingService.error('TemplateService: fetchTemplates failed', err);
      const stored = await StorageService.get<PWATemplate[]>(STORAGE_KEY);
      return stored || [];
    }
  }

  static async getTemplates(): Promise<PWATemplate[]> {
    const stored = await StorageService.get<PWATemplate[]>(STORAGE_KEY);
    if (stored && stored.length) return stored;
    return this.fetchTemplates();
  }

  static async downloadTemplate(template: PWATemplate): Promise<string> {
    try {
      const dir = `${FileSystem.cacheDirectory}pwa_templates`;
      await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
      const dest = `${dir}/${template.id}.zip`;
      await FileSystem.downloadAsync(template.downloadUrl, dest);
      return dest;
    } catch (err) {
      loggingService.error('TemplateService: downloadTemplate failed', err);
      throw err;
    }
  }
}
