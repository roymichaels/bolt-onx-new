import { themeService, ThemeService } from '../theme/ThemeService';
import { STORAGE_KEYS, __resetStorage, __storageData } from '../test-utils/mockStorage';

jest.mock('../storage', () => require('../test-utils/mockStorage'));

beforeEach(() => {
  __resetStorage();
});

describe('ThemeService', () => {
  it('persists theme selection', async () => {
    await themeService.setTheme('dark');
    expect(__storageData[STORAGE_KEYS.THEME]).toBe('dark');
    const svc = new ThemeService();
    await svc.init();
    expect(svc.getThemeName()).toBe('dark');
  });
});
