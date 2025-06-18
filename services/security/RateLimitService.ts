export class RateLimitService {
  private limit: number;
  private interval: number;
  private requests: Map<string, number[]> = new Map();

  constructor(limit: number, interval: number) {
    this.limit = limit;
    this.interval = interval;
  }

  isAllowed(key: string): boolean {
    const now = Date.now();
    const reqs = this.requests.get(key) || [];
    const recent = reqs.filter(t => t > now - this.interval);

    if (recent.length < this.limit) {
      recent.push(now);
      this.requests.set(key, recent);
      return true;
    }

    return false;
  }

  reset(key?: string): void {
    if (key) {
      this.requests.delete(key);
    } else {
      this.requests.clear();
    }
  }
}
