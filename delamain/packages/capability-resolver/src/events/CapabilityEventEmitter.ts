import { EventEmitter } from 'events';
import { CapabilityEventMap } from '../types';

export class CapabilityEventEmitter {
  private emitter = new EventEmitter();

  public emit<K extends keyof CapabilityEventMap>(
    event: K,
    payload: CapabilityEventMap[K]
  ): void {
    this.emitter.emit(event, payload);
  }

  public on<K extends keyof CapabilityEventMap>(
    event: K,
    listener: (payload: CapabilityEventMap[K]) => void
  ): void {
    this.emitter.on(event, listener);
  }

  public off<K extends keyof CapabilityEventMap>(
    event: K,
    listener: (payload: CapabilityEventMap[K]) => void
  ): void {
    this.emitter.off(event, listener);
  }
}

// Global instance for convenience if needed, though dependency injection is preferred.
export const defaultCapabilityEventEmitter = new CapabilityEventEmitter();
