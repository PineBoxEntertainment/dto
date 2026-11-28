import { EventEmitter } from 'node:events';
import config = require('../config.js');
import logger = require('../log.js');
import { spawnSync } from 'node:child_process';
import type { GameSummaryDto, StartGameDto, RouterToNodePayloads, WorkerCommandArguments } from '../types/protocol.js';
import type { ZmqTransport } from '../communication/zmqTransport.js';
import { createTransport } from '../communication/zmqTransport.js';
import { parseRouterMessage, isWorkerMessage } from '../communication/validation.js';

interface WorkerEvents {
    onGameSync: [callback: (games: GameSummaryDto[]) => void];
    onStartGame: [game: StartGameDto];
    onSpectator: [game: RouterToNodePayloads['SPECTATOR']['game'], user: RouterToNodePayloads['SPECTATOR']['user']];
    onFailedConnect: [gameId: string, username: string];
    onCloseGame: [gameId: string];
    onCardData: [data: RouterToNodePayloads['CARDDATA']];
}
class ZmqSocket extends EventEmitter<WorkerEvents> {
    readonly socket: ZmqTransport;
    constructor(private listenAddress: string, private protocol: 'http' | 'https', private version: string) {
        super();
        this.socket = createTransport('dealer');
        const identity = process.env.SERVER || config.nodeIdentity;
        if(!identity) {
            this.socket.close(); throw new Error('nodeIdentity must be configured');
        }
        this.socket.identity = identity;
        this.socket.monitor();
        this.socket.on('connect', this.onConnect.bind(this));
        this.socket.on('message', this.onMessage.bind(this));
        this.socket.on('error', err => logger.error(err));
        try {
            this.socket.connect(`tcp://${config.mqHost}:${config.mqPort}`);
        } catch(err) {
            logger.info(err);
        }
    }

    send(...[command, arg]: WorkerCommandArguments): boolean {
        try {
            const json = JSON.stringify({ command, arg });
            const value: unknown = JSON.parse(json);
            if(!isWorkerMessage(value)) {
                throw new Error('Invalid outgoing ZeroMQ command or payload');
            }
            this.socket.send(json);
            return true;
        } catch(err) {
            logger.info(err); return false;
        }
    }
    onConnect() {
        this.emit('onGameSync', this.onGameSync.bind(this));
    }
    onGameSync(games: GameSummaryDto[]) {
        this.send('HELLO', {
            maxGames: config.maxGames, version: this.version, address: this.listenAddress,
            port: process.env.NODE_ENV === 'production' ? 80 : (process.env.PORT || config.socketioPort || 5000),
            protocol: this.protocol, games
        });
    }
    onMessage(...frames: Buffer[]) {
        try {
            if(frames[0]?.length !== 0) {
                throw new Error('Invalid ZeroMQ delimiter');
            }
            const message = parseRouterMessage(frames);
            switch(message.command) {
                case 'PING': this.send('PONG'); break;
                case 'STARTGAME': this.emit('onStartGame', message.arg); break;
                case 'SPECTATOR': this.emit('onSpectator', message.arg.game, message.arg.user); break;
                case 'CONNECTFAILED': this.emit('onFailedConnect', message.arg.gameId, message.arg.username); break;
                case 'CLOSEGAME': this.emit('onCloseGame', message.arg.gameId); break;
                case 'CARDDATA': this.emit('onCardData', message.arg); break;
                case 'RESTART':
                    logger.error('Got told to restart, executing pm2 restart..');
                    spawnSync('pm2', ['restart', this.socket.identity], { windowsHide: true });
                    break;
            }
        } catch(err) {
            logger.info(err);
        }
    }
    close() {
        this.socket.close();
    }
}
export = ZmqSocket;
