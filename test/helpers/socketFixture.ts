import {EventEmitter} from 'node:events';
import Socket = require('../../server/socket.js');
import type {SocketIoSocket} from '../../server/types/socket.js';

export function socket(id: string) {
    const raw = Object.assign(new EventEmitter(), {id, request: {}, join() {}, leave() {}, disconnect() {}});
    // Only the native event/request/identity surface is needed for reconnect.
    return new Socket(raw as unknown as SocketIoSocket, {config: {}});
}
