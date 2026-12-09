import { EventEmitter } from 'node:events';
import { EventPayloadMap, EventType } from './types.js';

class EventBus extends EventEmitter {
  emit<K extends keyof EventPayloadMap>(
    event: K,
    payload?: EventPayloadMap[K]
  ): boolean {
    return super.emit(event, payload);
  }

  on<K extends keyof EventPayloadMap>(
    event: K,
    listener: (payload: EventPayloadMap[K]) => void
  ): this {
    return super.on(event, listener);
  }

  off<K extends keyof EventPayloadMap>(
    event: K,
    listener: (payload: EventPayloadMap[K]) => void
  ): this {
    return super.off(event, listener);
  }
}

export const eventBus = new EventBus();
