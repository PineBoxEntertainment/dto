import type { ClientSocket } from './socket';

export interface ManagerEvents {
    reconnect_attempt: (attempt: number) => void;
    reconnect: (attempt: number) => void;
    reconnect_failed: () => void;
}
export interface SocketManager {
    on<Event extends keyof ManagerEvents>(event: Event, listener: ManagerEvents[Event]): this;
    off<Event extends keyof ManagerEvents>(event: Event, listener: ManagerEvents[Event]): this;
}
export interface ManagedSocket extends ClientSocket {
    io: SocketManager;
    connected: boolean;
}
export interface ConnectionOptions {
    path?: string;
    reconnection: boolean;
    reconnectionDelay: number;
    reconnectionDelayMax: number;
    reconnectionAttempts: number;
    forceNew: boolean;
    query: Record<string, string>;
}
