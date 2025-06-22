import { BusinessService } from '../business/BusinessService';
import { __resetStore } from '../test-utils/mockGun';

jest.mock('../gun', () => require('../test-utils/mockGun'));
jest.mock('../sea', () => ({
  seaService: { decryptSensitiveUserData: jest.fn(async (d: any) => d) },
}));

beforeEach(() => {
  __resetStore();
});

describe('BusinessService', () => {
  it('creates, retrieves, and updates a business', async () => {
    const biz = await BusinessService.createBusiness({
      name: 'TestBiz',
      slug: 'testbiz',
      description: 'Desc',
      category: 'tech',
      ownerId: 'u1',
      ownerName: 'Owner',
      primaryColor: '#123456',
      secondaryColor: '#654321',
      themeColor: '#111111',
    });

    const fetched = await BusinessService.getBusiness('testbiz');
    expect(fetched?.name).toBe('TestBiz');

    await BusinessService.updateBusiness(biz.id, {
      description: 'NewDesc',
      primaryColor: '#abcdef',
      themeColor: '#222222',
    });
    const updated = await BusinessService.getBusiness(biz.id);
    expect(updated?.description).toBe('NewDesc');
    expect(updated?.primaryColor).toBe('#abcdef');
    expect(updated?.themeColor).toBe('#222222');

    await BusinessService.deleteBusiness(biz.id);
    const deleted = await BusinessService.getBusiness(biz.id);
    expect(deleted).toBeNull();
  });

  it('retrieves businesses owned by admins', async () => {
    await BusinessService.createBusiness({
      name: 'AdminBiz',
      slug: 'adminbiz',
      description: 'Desc',
      category: 'tech',
      ownerId: 'admin1',
      ownerName: 'Admin',
    });
    await BusinessService.createBusiness({
      name: 'UserBiz',
      slug: 'userbiz',
      description: 'Desc',
      category: 'tech',
      ownerId: 'user1',
      ownerName: 'User',
    });

    const { gun } = require('../test-utils/mockGun');
    gun.get('onx_admin_roles').get('admin1').put({ role: 'internal_admin' });

    const admins = await BusinessService.getAdminBusinesses();
    expect(admins.length).toBe(1);
    expect(admins[0].ownerId).toBe('admin1');
  });
});
