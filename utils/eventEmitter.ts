export type EventHandler<T = any> = (data: T) => void;

class SimpleEventEmitter {
  private handlers: Record<string, Set<EventHandler>> = {};

  on<T = any>(event: string, handler: EventHandler<T>): () => void {
    if (!this.handlers[event]) {
      this.handlers[event] = new Set();
    }
    this.handlers[event].add(handler as EventHandler);
    return () => this.off(event, handler);
  }

  off<T = any>(event: string, handler: EventHandler<T>): void {
    this.handlers[event]?.delete(handler as EventHandler);
  }

  emit<T = any>(event: string, data: T): void {
    this.handlers[event]?.forEach(h => h(data));
  }
}

const eventEmitter = new SimpleEventEmitter();
export default eventEmitter;
