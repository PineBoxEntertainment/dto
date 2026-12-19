import logger = require('./log.js');
import { EventEmitter } from 'node:events';
import jwt = require('jsonwebtoken');
import Raven = require('raven');
import User = require('./models/User.js');
import type ConfigService = require('./services/ConfigService.js');
import type { ApplicationConfig } from './types/config.js';
import type { Serialized } from './types/protocol.js';
import type { UserData } from './types/user.js';
import type { SocketIoSocket, ClientToServerEvents, ClientEventArguments, ServerToClientEvents } from './types/socket.js';
import { userData, localUserData, validateClientArguments } from './communication/validation.js';
import { jwtUserId } from './api/validation.js';
import type { IncomingMessage } from 'node:http';

interface SocketOptions { configService?: ConfigService; config?: ApplicationConfig }
interface SocketEvents {
    authenticate: [socket: Socket, user: Serialized<UserData>];
    disconnect: [socket: Socket, reason: string];
}
type AuthenticatedSocket = Socket & { user: User };
class Socket extends EventEmitter<SocketEvents> {
    user: User | undefined;
    tIsClosing?: boolean;
    private readonly configService;
    private readonly config;
    private readonly request;

    constructor(readonly socket: SocketIoSocket, options: SocketOptions = {}) {
        super();
        // Existing JS handshakes attach a principal to IncomingMessage. Treat
        // that extension as unknown until validated, rather than trusting a cast.
        this.request = socket.request as IncomingMessage & { user?: unknown };
        if(localUserData(this.request.user)) {
            this.user = new User(this.request.user);
        }
        this.configService = options.configService;
        this.config = options.config;
        socket.on('error', this.onError.bind(this));
        socket.on('authenticate', this.onAuthenticate.bind(this));
        socket.on('disconnect', this.onDisconnect.bind(this));
    }
    get id() {
        return this.socket.id;
    }
    registerEvent<Event extends Exclude<keyof ClientToServerEvents, 'authenticate'>>(event: Event,
        callback: (socket: AuthenticatedSocket, ...args: ClientEventArguments<Event>) => unknown) {
        const listener = (...args: unknown[]) => {
            if(!validateClientArguments(event, args)) {
                logger.info(`Invalid Socket.IO payload: ${event}`); return;
            }
            this.onSocketEvent(callback, ...args);
        };
        // Socket.IO's conditional reserved-event type cannot reduce a generic
        // client key. The listener validates the tuple before calling consumers.
        const on = this.socket.on as (event: keyof ClientToServerEvents, listener: (...args: unknown[]) => void) => unknown;
        on.call(this.socket, event, listener);
    }
    joinChannel(channel: string) {
        return this.socket.join(channel);
    }
    leaveChannel(channel: string) {
        return this.socket.leave(channel);
    }
    send<Event extends keyof ServerToClientEvents>(event: Event, ...args: Parameters<ServerToClientEvents[Event]>) {
        this.socket.emit(event, ...args);
    }
    disconnect() {
        this.socket.disconnect();
    }
    onSocketEvent<Args extends unknown[]>(callback: (socket: AuthenticatedSocket, ...args: Args) => unknown, ...args: Args) {
        if(!this.isAuthenticated()) {
            return;
        }
        try {
            void Promise.resolve(callback(this, ...args)).catch(err => this.reportError(err, args));
        } catch(err) {
            this.reportError(err, args);
        }
    }
    isAuthenticated(): this is AuthenticatedSocket {
        return this.user !== undefined;
    }
    private getConfig<Key extends keyof ApplicationConfig>(key: Key): ApplicationConfig[Key] {
        return this.configService?.getValue(key) ?? this.config?.[key];
    }
    private reportError(err: unknown, args: unknown[]) {
        logger.info(err);
        if(this.getConfig('sentryDsn')) {
            Raven.captureException(err, { extra: args });
        }
    }
    onAuthenticate(token: unknown) {
        const secret = this.getConfig('secret');
        // The client responds to authfailed by immediately resending its current
        // token while checking HTTP auth. Preserve the previous silent rejection
        // here so an expired/invalid token cannot trigger a feedback loop.
        if(typeof token !== 'string' || !secret) {
            return;
        }
        jwt.verify(token, secret, (err, user: unknown) => {
            if(err || !jwtUserId(user) || !userData(user)) {
                return;
            }
            this.request.user = user;
            this.emit('authenticate', this, user);
        });
    }
    onDisconnect(reason: string) {
        this.emit('disconnect', this, reason);
    }
    onError(err: unknown) {
        logger.info('Socket.IO error', err, '. Socket ID ', this.socket.id);
    }
}
export = Socket;
