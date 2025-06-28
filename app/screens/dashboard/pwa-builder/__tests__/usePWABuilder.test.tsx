import { renderHook, act } from '@testing-library/react-hooks';
import { usePWABuilder } from '@/hooks/pwa-builder/usePWABuilder';
import { BusinessService } from '@/services/business/BusinessService';

jest.mock('@/services/business/BusinessService', () => ({
  BusinessService: { getBusiness: jest.fn() },
}));

const mockBiz = {
  id: 'b1',
  name: 'Biz',
  slug: 'biz',
  description: '',
  themeColor: '#fff',
  logo: '',
  banner: '',
} as any;

describe('usePWABuilder', () => {
  it('updates field state', () => {
    const { result } = renderHook(() => usePWABuilder());

    act(() => {
      result.current.updateField('name', 'MyApp');
    });

    expect(result.current.config.name).toBe('MyApp');
  });

  it('initializes from business and refreshes', async () => {
    (BusinessService.getBusiness as jest.Mock).mockResolvedValue({
      id: 'b1',
      name: 'Biz Updated',
      slug: 'biz',
      description: 'desc',
      themeColor: '#000',
      logo: 'icon.png',
      banner: 'banner.png',
    });

    const { result, waitForNextUpdate } = renderHook(() =>
      usePWABuilder(mockBiz)
    );
    expect(result.current.config.name).toBe('Biz');
    await waitForNextUpdate();
    expect(result.current.config.name).toBe('Biz Updated');
  });
});

export default function usePWABuilderHookTest() {
  return null;
}
