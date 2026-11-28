import type { MessageLike } from 'zeromq';
import zmq = require('zeromq/v5-compat');

// v5-compat exposes socket options through an `any` index signature. Limit the
// consumed API to the actual frame/event/identity types instead of spreading it.
export interface ZmqTransport {
    identity: string;
    linger: number;
    readonly closed: boolean;
    bind(address: string, callback?: (err?: Error) => void): unknown;
    connect(address: string): unknown;
    send(message: MessageLike | MessageLike[]): unknown;
    monitor(): unknown;
    close(): unknown;
    on(event: 'message', listener: (...frames: Buffer[]) => void): unknown;
    on(event: 'connect', listener: () => void): unknown;
    on(event: 'error', listener: (err: Error) => void): unknown;
}

export function createTransport(type: 'router' | 'dealer'): ZmqTransport {
    const socket = zmq.socket(type);
    return {
        get identity() {
            const identity = socket.getsockopt('identity');
            if(typeof identity !== 'string') {
                throw new TypeError('Invalid ZeroMQ identity');
            }
            return identity;
        },
        set identity(value: string) {
            socket.setsockopt('identity', value);
        },
        get linger() {
            const linger = socket.getsockopt('linger');
            if(typeof linger !== 'number') {
                throw new TypeError('Invalid ZeroMQ linger');
            }
            return linger;
        },
        set linger(value: number) {
            socket.setsockopt('linger', value);
        },
        get closed() {
            return socket.closed;
        },
        bind: (address, callback) => socket.bind(address, callback),
        connect: address => socket.connect(address),
        send: message => socket.send(message), monitor: () => socket.monitor(), close: () => socket.close(),
        on: (event: string, listener: ((...frames: Buffer[]) => void) | (() => void) | ((err: Error) => void)) => socket.on(event, listener)
    };
}
