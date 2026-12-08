import { EventBus, EventHandler, PlatformEvent } from '../../domain/interfaces/EventBus.js';

export class MemoryEventBus implements EventBus {
  private handlers: Map<string, Set<EventHandler>> = new Map();

  async publish(event: PlatformEvent): Promise<void> {
    const eventHandlers = this.handlers.get(event.type);
    if (eventHandlers) {
      const promises = Array.from(eventHandlers).map((handler) => handler(event));
      await Promise.all(promises);
    }
  }

  subscribe(eventType: string, handler: EventHandler): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, new Set());
    }
    this.handlers.get(eventType)!.add(handler);
  }

  unsubscribe(eventType: string, handler: EventHandler): void {
    const eventHandlers = this.handlers.get(eventType);
    if (eventHandlers) {
      eventHandlers.delete(handler);
    }
  }
}
