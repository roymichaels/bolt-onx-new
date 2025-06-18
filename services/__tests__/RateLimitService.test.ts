import { RateLimitService } from '../security/RateLimitService';

describe('RateLimitService', () => {
  it('allows requests under the limit', () => {
    const limiter = new RateLimitService(2, 1000);
    expect(limiter.isAllowed('a')).toBe(true);
    expect(limiter.isAllowed('a')).toBe(true);
  });

  it('blocks requests over the limit', () => {
    const limiter = new RateLimitService(2, 1000);
    expect(limiter.isAllowed('b')).toBe(true);
    expect(limiter.isAllowed('b')).toBe(true);
    expect(limiter.isAllowed('b')).toBe(false);
  });
});
