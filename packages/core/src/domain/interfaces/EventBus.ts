export interface PlatformEvent {
  id: string;
  type: string;
  timestamp: Date;
  payload: any;
}

export interface EventHandler {
  (event: PlatformEvent): Promise<void> | void;
}

export interface EventBus {
  publish(event: PlatformEvent): Promise<void>;
  subscribe(eventType: string, handler: EventHandler): void;
  unsubscribe(eventType: string, handler: EventHandler): void;
}
