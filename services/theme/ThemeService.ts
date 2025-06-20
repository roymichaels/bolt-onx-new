import { StorageService, STORAGE_KEYS } from '@/services/storage';
import { Theme, lightTheme, darkTheme } from '@/styles/theme';

export type ThemeName = 'light' | 'dark';

class ThemeService {
  private theme: ThemeName = 'light';
  private initialized = false;
  private listeners = new Set<(t: ThemeName) => void>();

  async init() {
    if (this.initialized) return;
    const stored = await StorageService.get<string>(STORAGE_KEYS.THEME);
    if (stored === 'dark' || stored === 'light') {
      this.theme = stored;
    }
    this.initialized = true;
  }

  getThemeName(): ThemeName {
    return this.theme;
  }

  async getTheme(): Promise<Theme> {
    await this.init();
    return this.theme === 'dark' ? darkTheme : lightTheme;
  }

  async setTheme(name: ThemeName) {
    await this.init();
    this.theme = name;
    await StorageService.set(STORAGE_KEYS.THEME, name);
    this.listeners.forEach((l) => l(name));
  }

  subscribe(cb: (t: ThemeName) => void) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }
}

export const themeService = new ThemeService();
export { ThemeService };
