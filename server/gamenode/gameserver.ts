import { Server as SocketIOServer, type ServerOptions } from 'socket.io';
import type { SocketIoSocket, SocketIoServer, SocketRequest, GameCommandArguments } from '../types/socket.js';
import type { StartGameDto, GameSummaryDto, SavedGameDto, RouterToNodePayloads } from '../types/protocol.js';
import type EngineGame = require('../game/game.js');
import type User = require('../models/User.js');
import { gameSummary, savedGame, userData, gameCommandArguments } from '../communication/validation.js';
import { isRecord, jwtUserId } from '../api/validation.js';
import { serialize } from '../communication/serialize.js';
import jwt = require('jsonwebtoken');
import Raven = require('raven');
import http = require('http');
import https = require('https');
import fs = require('fs');
import paths = require('../paths');

import config = require('../config');
import { detectBinary } from '../util.js';
import logger = require('../log.js');
import ZmqSocket = require('./zmqsocket.js');
import Game = require('../game/game.js');
import Socket = require('../socket.js');
import version = require('../../version.js');

if(config.sentryDsn) {
    Raven.config(config.sentryDsn, {
        release: version.build,
        environment: process.env.NODE_ENV
    }).install();
}

type AuthenticatedSocket = Socket & { user: User };
interface GameServerOptions {
    zmqSocket?: Pick<ZmqSocket, 'on' | 'send' | 'close'>;
    io?: SocketIoServer;
    server?: http.Server | https.Server;
    listen?: boolean;
}
class GameServer {
    games: Record<string, EngineGame>;
    protocol: 'http' | 'https';
    host: string;
    readonly zmqSocket;
    readonly io: SocketIoServer;
    readonly server;
    private readonly timer;
    private readonly ownsIo: boolean;
    private readonly ownsTransport: boolean;
    cardData?: RouterToNodePayloads['CARDDATA']['cardData'];
    packData?: RouterToNodePayloads['CARDDATA']['packData'];
    restrictedListData?: RouterToNodePayloads['CARDDATA']['restrictedListData'];
    constructor(dependencies: GameServerOptions = {}) {
        this.ownsIo = !dependencies.io;
        this.ownsTransport = !dependencies.zmqSocket;
        this.games = {};
        let privateKey: string | undefined;
        let certificate: string | undefined;

        this.protocol = 'https';

        try {
            if(!config.keyPath || !config.certPath) {
                throw new Error('TLS certificates are not configured');
            }
            privateKey = fs.readFileSync(paths.resolve(config.keyPath)).toString();
            certificate = fs.readFileSync(paths.resolve(config.certPath)).toString();
        } catch{
            this.protocol = 'http';
        }

        this.host = process.env.HOST || config.host || 'localhost';

        this.zmqSocket = dependencies.zmqSocket || new ZmqSocket(this.host, this.protocol, version.build);
        this.zmqSocket.on('onStartGame', this.onStartGame.bind(this));
        this.zmqSocket.on('onSpectator', this.onSpectator.bind(this));
        this.zmqSocket.on('onGameSync', this.onGameSync.bind(this));
        this.zmqSocket.on('onFailedConnect', this.onFailedConnect.bind(this));
        this.zmqSocket.on('onCloseGame', this.onCloseGame.bind(this));
        this.zmqSocket.on('onCardData', this.onCardData.bind(this));

        let server: http.Server | https.Server;

        if(!privateKey || !certificate) {
            server = http.createServer();
        } else {
            server = https.createServer({ key: privateKey, cert: certificate });
        }

        this.server = dependencies.server || server;
        if(dependencies.listen !== false) {
            this.server.listen(Number(process.env.PORT || config.socketioPort || 5000));
        }

        const options: Partial<ServerOptions> = {
            perMessageDeflate: false,
            cors: {
                origin: process.env.NODE_ENV === 'production'
                    ? [/^http(s)?:\/\/(www\.)?doomtown\.online(:)?.*/, /^http(s)?:\/\/dev\.doomtown\.us:.*/]
                    : true,
                methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
            }
        };

        if(process.env.NODE_ENV !== 'production') {
            options.path = '/' + (process.env.SERVER || config.nodeIdentity) + '/socket.io';
        }

        this.io = dependencies.io || new SocketIOServer(this.server, { ...options, pingTimeout: 30000 });
        this.io.use(this.handshake.bind(this));

        this.io.on('connection', this.onConnection.bind(this));

        this.timer = setInterval(() => this.clearStaleAndFinishedGames(), 30 * 1000);
    }

    debugDump() {
        const games = Object.values(this.games).map(game => {
            const players = Object.values(game.playersAndSpectators).map(player => {
                return {
                    name: player.name,
                    left: player.left,
                    disconnected: !!player.disconnectedAt,
                    id: player.id,
                    spectator: player.isSpectator()
                };
            });

            return {
                name: game.name,
                players: players,
                id: game.id,
                started: game.started,
                startedAt: game.startedAt
            };
        });

        return {
            games: games,
            gameCount: Object.keys(this.games).length
        };
    }

    handleError(game: EngineGame, e: unknown) {
        logger.error(e);

        if(config.sentryDsn) {
            const gameState = game.getState();
            const debugData: Record<string, unknown> = {};

            if(e instanceof Error && e.message.includes('Maximum call stack')) {
                debugData.badSerializaton = detectBinary(gameState);
            } else {
                const snapshot = isRecord(gameState) ? { ...gameState, players: undefined, messages: undefined } : gameState;
                debugData.game = snapshot;

                debugData.messages = game.getPlainTextLog();

                game.getPlayers().forEach(player => {
                    debugData[player.name] = player.getState?.(player);
                });
            }

            Raven.captureException(e, { extra: debugData });
        }

        if(game) {
            game.addMessage('A Server error has occured processing your game state, apologies.  Your game may now be in an inconsistent state, or you may be able to continue.  The error has been logged.');
        }
    }

    closeGame(game: EngineGame) {
        for(const player of Object.values(game.getPlayersAndSpectators())) {
            if(player.socket) {
                player.socket.tIsClosing = true;
                player.socket.disconnect();
            }
        }

        delete this.games[game.id];
        this.zmqSocket.send('GAMECLOSED', { game: game.id });
    }

    clearStaleAndFinishedGames() {
        const timeout = 20 * 60 * 1000;

        const staleGames = Object.values(this.games).filter(game => game.finishedAt && (Date.now() - game.finishedAt.getTime() > timeout));
        for(const game of staleGames) {
            logger.info('closed finished game', game.id, 'due to inactivity');
            this.closeGame(game);
        }

        const emptyGames = Object.values(this.games).filter(game => game.isEmpty());
        for(const game of emptyGames) {
            logger.info('closed empty game', game.id);
            this.closeGame(game);
        }
    }

    runAndCatchErrors(game: EngineGame, func: () => void) {
        try {
            func();
        } catch(e) {
            this.handleError(game, e);

            this.sendGameState(game);
        }
    }

    findGameForUser(username: string) {
        return Object.values(this.games).find(game => {
            const player = game.playersAndSpectators[username];

            if(!player || player.left) {
                return false;
            }

            return true;
        });
    }

    sendGameState(game: EngineGame) {
        Object.values(game.getPlayersAndSpectators()).forEach(player => {
            if(player.left || player.disconnectedAt || !player.socket) {
                return;
            }

            player.socket.send('gamestate', game.getState(player.name));
        });
    }

    handshake(socket: SocketIoSocket, next: (error?: Error) => void) {
        if(typeof socket.handshake.query.token === 'string' && socket.handshake.query.token !== 'undefined' && config.secret) {
            jwt.verify(socket.handshake.query.token, config.secret, function(err, user: unknown) {
                if(err || !jwtUserId(user) || !userData(user)) {
                    return;
                }

                (socket.request as SocketRequest).user = user;
            });
        }

        next();
    }

    gameWon(game: EngineGame) {
        this.zmqSocket.send('GAMEWIN', { game: this.getSavedGame(game) });
    }

    rematch(game: EngineGame) {
        this.zmqSocket.send('REMATCH', { game: this.getSavedGame(game) });

        for(const player of Object.values(game.getPlayersAndSpectators())) {
            if(player.left || player.disconnected || !player.socket) {
                continue;
            }

            player.socket.send('cleargamestate');
            player.socket.leaveChannel(game.id);
            player.left = true; // So they don't get game state sent after the /rematch command is issued
        }

        delete this.games[game.id];
    }

    onStartGame(pendingGame: StartGameDto) {
        const game = new Game(pendingGame, { router: this, cardData: this.cardData, packData: this.packData, restrictedListData: this.restrictedListData });
        game.on('onTimeExpired', () => {
            this.sendGameState(game);
        });
        this.games[pendingGame.id] = game;

        game.started = true;
        for(const player of Object.values(pendingGame.players)) {
            if(!player.deck) {
                throw new Error('Cannot start a game without a selected player deck');
            }
            game.selectDeck(player.name, player.deck);
        }
        if(game.gameType === 'solo') {
            if(!pendingGame.soloPlayer?.deck) {
                throw new Error('Cannot start a solo game without an automaton deck');
            }
            game.selectDeckForAutomaton(pendingGame.soloPlayer.deck);
        }

        game.initialise();
        if(pendingGame.rematch) {
            game.addAlert('info', 'The rematch is ready');
        }
    }

    onSpectator(pendingGame: RouterToNodePayloads['SPECTATOR']['game'], user: RouterToNodePayloads['SPECTATOR']['user']) {
        const game = this.games[pendingGame.id];
        if(!game) {
            return;
        }

        game.watch('TBA', user);

        this.sendGameState(game);
    }

    onGameSync(callback: (games: GameSummaryDto[]) => void) {
        const gameSummaries = Object.values(this.games).map(game => {
            const snapshot = game.getSummary(undefined, { fullData: true });
            if(!isRecord(snapshot)) {
                throw new Error('Invalid engine game summary');
            }
            const retGame: unknown = serialize({ ...snapshot, password: game.password });
            if(!gameSummary(retGame)) {
                throw new Error('Invalid serialized engine game summary');
            }

            return retGame;
        });

        logger.info('syncing', gameSummaries.length, ' games');

        callback(gameSummaries);
    }

    onFailedConnect(gameId: string, username: string) {
        const game = this.findGameForUser(username);
        if(!game || game.id !== gameId) {
            return;
        }

        game.failedConnect(username);

        if(game.isEmpty()) {
            delete this.games[game.id];

            this.zmqSocket.send('GAMECLOSED', { game: game.id });
        }

        this.sendGameState(game);
    }

    onCloseGame(gameId: string) {
        const game = this.games[gameId];
        if(!game) {
            return;
        }

        for(const player of Object.values(game.getPlayersAndSpectators())) {
            if(player.socket) {
                player.socket.send('cleargamestate');
                player.socket.leaveChannel(game.id);
            }
        }

        delete this.games[gameId];
        this.zmqSocket.send('GAMECLOSED', { game: game.id });
    }

    onCardData(cardData: RouterToNodePayloads['CARDDATA']) {
        this.cardData = cardData.cardData;
        this.packData = cardData.packData;
        this.restrictedListData = cardData.restrictedListData;
    }

    onConnection(ioSocket: SocketIoSocket) {
        const socket = new Socket(ioSocket, { config });
        if(!socket.isAuthenticated()) {
            logger.info('socket connected with no user, disconnecting');
            socket.disconnect();
            return;
        }
        const game = this.findGameForUser(socket.user.username);
        if(!game) {
            logger.info('No game for', socket.user.username, 'disconnecting');
            socket.send('cleargamestate');
            socket.disconnect();
            return;
        }

        const player = game.playersAndSpectators[socket.user.username];
        if(!player) {
            return;
        }

        player.lobbyId = player.lobbyId || player.id;
        player.id = socket.id;
        player.connectionSucceeded = true;
        if(player.disconnectedAt) {
            logger.info(`user '${socket.user.username}' reconnected to game`);
            game.reconnect(socket, player.name);
        }

        socket.joinChannel(game.id);

        player.socket = socket;

        if(!player.isSpectator() && !player.disconnectedAt) {
            game.addMessage('{0} has connected to the game server', player);
        }

        this.sendGameState(game);

        socket.registerEvent('game', this.onGameMessage.bind(this));
        socket.on('disconnect', this.onSocketDisconnected.bind(this));
    }

    onSocketDisconnected(socket: Socket, reason: string) {
        if(!socket.user) {
            return;
        }
        const game = this.findGameForUser(socket.user.username);
        if(!game) {
            return;
        }

        logger.info(`user '${socket.user.username}' disconnected from a game: ${reason}`);

        const player = game.playersAndSpectators[socket.user.username];
        if(player.id !== socket.id) {
            return;
        }

        const isSpectator = player && player.isSpectator();

        game.disconnect(socket.user.username);

        if(!socket.tIsClosing) {
            if(game.isEmpty()) {
                delete this.games[game.id];

                this.zmqSocket.send('GAMECLOSED', { game: game.id });
            } else if(isSpectator) {
                this.zmqSocket.send('PLAYERLEFT', { gameId: game.id, game: this.getSavedGame(game), player: socket.user.username, spectator: true });
            }
        }

        this.sendGameState(game);
    }

    onLeaveGame(socket: AuthenticatedSocket) {
        const game = this.findGameForUser(socket.user.username);
        if(!game) {
            socket.send('cleargamestate');
            return;
        }

        const player = game.playersAndSpectators[socket.user.username];
        const isSpectator = player.isSpectator();

        game.leave(socket.user.username);

        this.zmqSocket.send('PLAYERLEFT', {
            gameId: game.id,
            game: this.getSavedGame(game),
            player: socket.user.username,
            spectator: isSpectator
        });

        socket.send('cleargamestate');
        socket.leaveChannel(game.id);

        if(game.isEmpty()) {
            delete this.games[game.id];

            this.zmqSocket.send('GAMECLOSED', { game: game.id });
        }

        this.sendGameState(game);
    }

    private getSavedGame(game: EngineGame): SavedGameDto {
        const value: unknown = serialize(game.getSaveState());
        if(!savedGame(value)) {
            throw new Error('Invalid serialized engine save data');
        }
        return value;
    }

    onGameMessage(socket: AuthenticatedSocket, ...message: GameCommandArguments) {
        if(!gameCommandArguments(message)) {
            return;
        }
        if(message[0] === 'leavegame') {
            this.onLeaveGame(socket);
            return;
        }
        const game = this.findGameForUser(socket.user.username);
        if(!game) {
            return;
        }
        this.runAndCatchErrors(game, () => {
            const username = socket.user.username;
            switch(message[0]) {
                case 'concede': game.concede(username); break;
                case 'cardClicked': game.cardClicked(username, message[1]); break;
                case 'outfitCardClicked': game.outfitCardClicked(username); break;
                case 'showDrawDeck': game.showDrawDeck(username, message[1]); break;
                case 'chat': game.chat(username, message[1]); break;
                case 'discardFromDrawHand': game.discardFromDrawHand(username, message[1]); break;
                case 'clearDrawHandSelection': game.clearDrawHandSelection(username); break;
                case 'shuffleDeck': game.shuffleDeck(username); break;
                case 'drop': game.drop(username, message[1], message[2], message[3], message[4]); break;
                case 'menuButton': game.menuButton(username, message[1], message[2], message[3]); break;
                case 'menuItemClick': game.menuItemClick(username, message[1], message[2]); break;
                case 'toggleTimerSetting': game.toggleTimerSetting(username, message[1], message[2]); break;
                case 'togglePauseTimer': game.togglePauseTimer(username); break;
                case 'changeStat': game.changeStat(username, message[1], message[2], message[3]); break;
            }
            game.continue();
            this.sendGameState(game);
        });
    }

    close() {
        clearInterval(this.timer);
        if(this.ownsTransport) {
            this.zmqSocket.close();
        }
        if(this.ownsIo) {
            this.io.close();
        } else if(this.server.listening) {
            this.server.close();
        }
    }
}
export = GameServer;
