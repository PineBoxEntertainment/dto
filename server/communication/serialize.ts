import type { Serialized } from '../types/protocol.js';

// Use only for plain data snapshots, never engine instances. This matches the
// JSON conversion performed by Socket.IO and ZeroMQ (Dates and MongoDB IDs).
export function serialize<T>(value: T): Serialized<T> {
    return JSON.parse(JSON.stringify(value)) as Serialized<T>;
}
