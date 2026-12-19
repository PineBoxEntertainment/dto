import logger = require('./log.js');
import monk from 'monk';
import type { IMonkManager } from 'monk';
import { EventEmitter } from 'node:events';
import GameService = require('./services/GameService.js');
import ServiceFactory = require('./services/ServiceFactory.js');
import type ConfigService = require('./services/ConfigService.js');
import type { GameNode, GameNodeStatus, GameSummaryDto, SavedGameDto, RouterToNodeMessage, RouterCommandArguments } from './types/protocol.js';
import type { UserDetails } from './types/user.js';
import type { SavedGameData } from './types/services.js';
import type { ZmqTransport } from './communication/zmqTransport.js';
import { createTransport } from './communication/zmqTransport.js';
import { parseWorkerMessage, isRouterMessage } from './communication/validation.js';
import { requiredConfig } from './api/http.js';

interface RouterEvents {
    onWorkerStarted: [identity: string];
    onNodeReconnected: [identity: string, games: GameSummaryDto[]];
    onGameRematch: [game: SavedGameDto];
    onGameClosed: [id: string];
    onPlayerLeft: [gameId: string, player: string];
    onWorkerTimedOut: [identity: string];
}
interface RoutableGame {
    id: string;
    node?: GameNode;
    getSaveState(): SavedGameData;
    // Accept a local snapshot; serialize and validate before transmitting it.
    getStartGameDetails(): unknown;
}
interface RouterOptions {
    configService?: ConfigService;
    gameService?: Pick<GameService, 'create' | 'update'>;
    transport?: ZmqTransport;
}
class GameRouter extends EventEmitter<RouterEvents> {
    readonly workers: Record<string, GameNode | undefined> = {};
    private readonly router: ZmqTransport;
    private readonly gameService;
    private readonly workerTimeout;
    private readonly timer;
    private readonly database?: IMonkManager;

    constructor(options: RouterOptions = {}) {
        super();
        Object.setPrototypeOf(this.workers, null);
        const configService = options.configService || ServiceFactory.configService();
        if(options.gameService) {
            this.gameService = options.gameService;
        } else {
            this.database = monk(requiredConfig(configService, 'dbPath'));
            this.gameService = new GameService(this.database);
        }
        this.workerTimeout = configService.getValue('workerTimeout') || 1;
        this.router = options.transport || createTransport('router');
        this.router.on('error', err => logger.error(err));
        this.router.bind(`tcp://0.0.0.0:${configService.getValue('mqPort')}`, err => {
            if(err) {
                logger.info(err);
            }
        });
        this.router.on('message', this.onMessage.bind(this));
        this.timer = setInterval(this.checkTimeouts.bind(this), 1000 * 60);
    }
    startGame(game: RoutableGame) {
        const node = this.getNextAvailableGameNode();
        if(!node) {
            logger.error('Could not find new node for game'); return;
        }
        const message = this.prepareMessage({ command: 'STARTGAME', arg: game.getStartGameDetails() });
        if(!message) {
            return;
        }
        void this.gameService.create(game.getSaveState()).catch((err: unknown) => logger.error(err));
        node.numGames++;
        this.sendMessage(node.identity, message);
        return node;
    }
    addSpectator(game: Pick<RoutableGame, 'id' | 'node'>, user: UserDetails) {
        if(!game.node) {
            return;
        }
        const message = this.prepareMessage({ command: 'SPECTATOR', arg: { game, user } });
        if(message) {
            this.sendMessage(game.node.identity, message);
        }
    }
    getNextAvailableGameNode(): GameNode | undefined {
        let selected: GameNode | undefined;
        for(const worker of Object.values(this.workers)) {
            if(!worker || (worker.maxGames !== undefined && worker.numGames >= worker.maxGames) || worker.disabled || worker.disconnected) {
                continue;
            }
            if(!selected || selected.numGames > worker.numGames) {
                selected = worker;
            }
        }
        return selected;
    }
    getNodeStatus(): GameNodeStatus[] {
        return Object.values(this.workers).filter((worker): worker is GameNode => worker !== undefined).map(worker => ({
            name: worker.identity, numGames: worker.numGames,
            status: worker.disconnected ? 'disconnected' : worker.disabled ? 'disabled' : 'active', version: worker.version
        }));
    }
    disableNode(name: string) {
        const worker = this.workers[name]; if(!worker) {
            return false;
        } worker.disabled = true; return true;
    }
    enableNode(name: string) {
        const worker = this.workers[name]; if(!worker) {
            return false;
        } worker.disabled = false; return true;
    }
    toggleNode(name: string) {
        const worker = this.workers[name]; if(!worker) {
            return false;
        } worker.disabled = !worker.disabled; return true;
    }
    restartNode(name: string) {
        if(!this.workers[name]) {
            return false;
        } return this.sendCommand(name, 'RESTART', {});
    }
    notifyFailedConnect(game: Pick<RoutableGame, 'id' | 'node'>, username: string) {
        if(game.node) {
            this.sendCommand(game.node.identity, 'CONNECTFAILED', { gameId: game.id, username });
        }
    }
    closeGame(game: Pick<RoutableGame, 'id' | 'node'>) {
        if(game.node) {
            this.sendCommand(game.node.identity, 'CLOSEGAME', { gameId: game.id });
        }
    }

    onMessage(...frames: Buffer[]) {
        let message;
        try {
            message = parseWorkerMessage(frames);
        } catch(err) {
            logger.info(err); return;
        }
        const identity = frames[0]?.toString();
        if(!identity) {
            logger.info('Invalid ZeroMQ worker identity'); return;
        }
        let worker = this.workers[identity];
        if(!worker && message.command !== 'HELLO') {
            logger.error('Message received for unknown worker', identity); return;
        }
        if(worker?.disconnected) {
            logger.info(`Worker ${identity} came back`); worker.disconnected = false;
        }
        switch(message.command) {
            case 'HELLO':
                // Install the worker before notifying consumers; callbacks may
                // immediately request its status or send its initial card data.
                worker = { identity, maxGames: message.arg.maxGames, numGames: message.arg.games.length,
                    address: message.arg.address, port: message.arg.port, protocol: message.arg.protocol, version: message.arg.version };
                this.workers[identity] = worker;
                this.emit('onWorkerStarted', identity);
                this.emit('onNodeReconnected', identity, message.arg.games);
                break;
            case 'PONG': if(worker) {
                worker.pingSent = undefined;
            } else {
                logger.error('PONG received for unknown worker');
            } break;
            case 'GAMEWIN': void this.gameService.update(message.arg.game).catch((err: unknown) => logger.error(err)); break;
            case 'REMATCH':
                void this.gameService.update(message.arg.game).catch((err: unknown) => logger.error(err));
                if(worker) {
                    worker.numGames--;
                } else {
                    logger.error('Got close game for non existant worker', identity);
                }
                this.emit('onGameRematch', message.arg.game);
                break;
            case 'GAMECLOSED':
                if(worker) {
                    worker.numGames--;
                } else {
                    logger.error('Got close game for non existant worker', identity);
                }
                this.emit('onGameClosed', message.arg.game);
                break;
            case 'PLAYERLEFT':
                if(!message.arg.spectator) {
                    void this.gameService.update(message.arg.game).catch((err: unknown) => logger.error(err));
                }
                this.emit('onPlayerLeft', message.arg.gameId, message.arg.player);
                break;
        }
        if(worker) {
            worker.lastMessage = Date.now();
        }
    }
    private prepareMessage(value: unknown): RouterToNodeMessage | undefined {
        try {
            const serialized: unknown = JSON.parse(JSON.stringify(value));
            if(!isRouterMessage(serialized)) {
                throw new Error('Invalid outgoing ZeroMQ command or payload');
            }
            return serialized;
        } catch(err) {
            logger.info(err); return undefined;
        }
    }
    private sendMessage(identity: string, message: RouterToNodeMessage) {
        this.router.send([identity, '', JSON.stringify(message)]);
    }
    sendCommand(identity: string, ...[command, arg]: RouterCommandArguments): boolean {
        const message = this.prepareMessage({ command, arg });
        if(!message) {
            return false;
        }
        this.sendMessage(identity, message);
        return true;
    }
    checkTimeouts() {
        const now = Date.now(), timeout = this.workerTimeout * 60 * 1000;
        for(const worker of Object.values(this.workers)) {
            if(!worker || worker.disconnected) {
                continue;
            }
            if(worker.pingSent && now - worker.pingSent > timeout) {
                logger.info('worker', worker.identity + ' timed out'); worker.disconnected = true;
                this.emit('onWorkerTimedOut', worker.identity);
            } else if(!worker.pingSent && worker.lastMessage !== undefined && now - worker.lastMessage > timeout) {
                worker.pingSent = now; this.sendCommand(worker.identity, 'PING');
            }
        }
    }
    close() {
        clearInterval(this.timer);
        this.router.close();
        if(this.database) {
            void this.database.close().catch((err: unknown) => logger.error(err));
        }
    }
}
export = GameRouter;
