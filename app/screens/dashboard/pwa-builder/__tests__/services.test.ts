import axios from 'axios';
import { PWABuilderService } from '@/services/pwa-builder/PWABuilderService';
import { DeploymentService } from '@/services/pwa-builder/DeploymentService';
import { __resetStore } from '@/services/test-utils/mockGun';

jest.mock('@/services/gun', () => require('@/services/test-utils/mockGun'));
jest.mock('axios');

const mockedPost = axios.post as jest.Mock;

beforeEach(() => {
  __resetStore();
  mockedPost.mockReset();
});

describe('PWABuilderService', () => {
  it('creates, updates and deletes config', async () => {
    const id = await PWABuilderService.createConfig({
      name: 'A',
      shortName: 'a',
      description: '',
      themeColor: '#fff',
      backgroundColor: '#fff',
      icon: '',
      screenshot: '',
    });
    const config = await PWABuilderService.getConfig(id);
    expect(config?.name).toBe('A');

    await PWABuilderService.updateConfig(id, { name: 'B' });
    const updated = await PWABuilderService.getConfig(id);
    expect(updated?.name).toBe('B');

    const all = await PWABuilderService.getAllConfigs();
    expect(all.length).toBe(1);

    await PWABuilderService.deleteConfig(id);
    const deleted = await PWABuilderService.getConfig(id);
    expect(deleted).toBeNull();
  });
});

describe('DeploymentService', () => {
  it('uploads file to pinata', async () => {
    process.env.EXPO_PUBLIC_PINATA_JWT = 't';
    mockedPost.mockResolvedValue({ data: { IpfsHash: 'hash123' } });
    const file = new File(['data'], 'build.zip');
    const { url } = await DeploymentService.upload(file, 't1');
    expect(mockedPost).toHaveBeenCalled();
    expect(url).toContain('hash123');
  });

  it('uploadBuild returns null on failure', async () => {
    process.env.EXPO_PUBLIC_PINATA_JWT = 't';
    mockedPost.mockRejectedValue(new Error('fail'));
    const file = new File(['x'], 'build.zip');
    const url = await DeploymentService.uploadBuild(file);
    expect(url).toBeNull();
  });
});

export default function ServicesTest() {
  return null;
}
