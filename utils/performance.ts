import { ENV } from '@/config/environment';

class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private timers: Map<string, number> = new Map();

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  startTimer(name: string): void {
    if (ENV.ENABLE_PERFORMANCE_MONITORING) {
      this.timers.set(name, Date.now());
    }
  }

  endTimer(name: string): number {
    if (!ENV.ENABLE_PERFORMANCE_MONITORING) return 0;

    const startTime = this.timers.get(name);
    if (!startTime) {
      console.warn(`Performance timer "${name}" was not started`);
      return 0;
    }

    const duration = Date.now() - startTime;
    this.timers.delete(name);
    
    console.log(`Performance: ${name} took ${duration}ms`);
    return duration;
  }

  measureAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
    if (!ENV.ENABLE_PERFORMANCE_MONITORING) {
      return fn();
    }

    this.startTimer(name);
    return fn().finally(() => {
      this.endTimer(name);
    });
  }

  measure<T>(name: string, fn: () => T): T {
    if (!ENV.ENABLE_PERFORMANCE_MONITORING) {
      return fn();
    }

    this.startTimer(name);
    try {
      return fn();
    } finally {
      this.endTimer(name);
    }
  }
}

export const performanceMonitor = PerformanceMonitor.getInstance();

// Convenience functions
export const startTimer = (name: string) => performanceMonitor.startTimer(name);
export const endTimer = (name: string) => performanceMonitor.endTimer(name);
export const measureAsync = <T>(name: string, fn: () => Promise<T>) => 
  performanceMonitor.measureAsync(name, fn);
export const measure = <T>(name: string, fn: () => T) => 
  performanceMonitor.measure(name, fn);