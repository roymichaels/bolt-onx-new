import { BusinessService } from '../business/BusinessService';
import { __resetStore } from '../test-utils/mockGun';

jest.mock('../gun', () => require('../test-utils/mockGun'));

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
    });

    const fetched = await BusinessService.getBusiness('testbiz');
    expect(fetched?.name).toBe('TestBiz');

    await BusinessService.updateBusiness(biz.id, { description: 'NewDesc', primaryColor: '#abcdef' });
    const updated = await BusinessService.getBusiness(biz.id);
    expect(updated?.description).toBe('NewDesc');
    expect(updated?.primaryColor).toBe('#abcdef');

    await BusinessService.deleteBusiness(biz.id);
    const deleted = await BusinessService.getBusiness(biz.id);
    expect(deleted).toBeNull();
  });
});
