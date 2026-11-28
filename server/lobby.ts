import { Server as SocketIOServer } from 'socket.io';
import type { Server as HttpServer } from 'node:http';
import type { IMonkManager } from 'monk';
import type { SocketIoSocket, SocketIoServer, NewGameRequest, SocketRequest } from './types/socket.js';
import type { Serialized, GameNode, GameSummaryDto, SavedGameDto } from './types/protocol.js';
import type { UserData, UserSummary } from './types/user.js';
import type { LobbyMessageData, MotdWrite } from './types/services.js';
import type { RestrictedListData } from './types/cards.js';
import type ConfigService = require('./services/ConfigService.js');
import type MessageService = require('./services/MessageService.js');
import type UserService = require('./services/UserService.js');
import { requiredConfig } from './api/http.js';
import { jwtUserId } from './api/validation.js';
import { userData } from './communication/validation.js';
import { serialize } from './communication/serialize.js';
import Socket = require('./socket.js');
import jwt = require('jsonwebtoken');
import moment = require('moment');
import { validateDeck, formatDeckAsFullCards } from 'townsquare-deck-helper';

import logger = require('./log.js');
import release = require('../version.js');
const version = moment(release.releaseDate, 'YYYY-MM-DD', true);
import PendingGame = require('./pendinggame.js');
import GameRouter = require('./gamerouter.js');
import ServiceFactory = require('./services/ServiceFactory');
import DeckService = require('./services/DeckService.js');
import CardService = require('./services/CardService.js');
import EventService = require('./services/EventService.js');
import User = require('./models/User');
import ArrayHelpers = require('./Array.js');

type AuthenticatedSocket = Socket & { user: User };
interface LobbyOptions {
    db?: IMonkManager;
    configService?: ConfigService;
    messageService?: MessageService;
    deckService?: DeckService;
    cardService?: CardService;
    eventService?: EventService;
    userService?: UserService;
    router?: GameRouter;
    io?: SocketIoServer;
}
class Lobby {
    sockets: Record<string, Socket>;
    users: Record<string, User>;
    games: Record<string, PendingGame>;
    readonly configService;
    readonly messageService;
    readonly deckService;
    readonly cardService;
    readonly eventService;
    readonly userService;
    readonly router;
    readonly io: SocketIoServer;
    private readonly timer;
    private readonly ownsRouter: boolean;
    private readonly ownsIo: boolean;
    constructor(server: HttpServer, options: LobbyOptions = {}) {
        this.ownsRouter = !options.router;
        this.ownsIo = !options.io;
        const database = () => {
            if(!options.db) {
                throw new Error('Lobby database must be provided unless services are injected');
            }
            return options.db;
        };
        this.sockets = {};
        this.users = {};
        this.games = {};
        this.configService = options.configService || ServiceFactory.configService();
        this.messageService = options.messageService || ServiceFactory.messageService(database());
        this.deckService = options.deckService || new DeckService(database());
        this.cardService = options.cardService || new CardService(database());
        this.eventService = options.eventService || new EventService(database());
        this.userService = options.userService || ServiceFactory.userService(database(), this.configService);
        this.router = options.router || new GameRouter();

        this.router.on('onGameClosed', this.onGameClosed.bind(this));
        this.router.on('onGameRematch', this.onGameRematch.bind(this));
        this.router.on('onPlayerLeft', this.onPlayerLeft.bind(this));
        this.router.on('onWorkerTimedOut', this.onWorkerTimedOut.bind(this));
        this.router.on('onNodeReconnected', this.onNodeReconnected.bind(this));
        this.router.on('onWorkerStarted', this.onWorkerStarted.bind(this));

        this.userService.on('onBlocklistChanged', this.onBlocklistChanged.bind(this));

        this.io = options.io || new SocketIOServer(server, { perMessageDeflate: false, pingTimeout: 30000 });
        this.io.use(this.handshake.bind(this));
        this.io.on('connection', this.onConnection.bind(this));

        this.messageService.on('messageDeleted', messageId => {
            this.io.emit('removemessage', messageId);
        });

        this.timer = setInterval(() => this.clearStalePendingGames(), 60 * 1000);
    }

    // External methods
    getStatus() {
        return this.router.getNodeStatus();
    }

    disableNode(nodeName: string) {
        return this.router.disableNode(nodeName);
    }

    enableNode(nodeName: string) {
        return this.router.enableNode(nodeName);
    }

    debugDump() {
        const games = Object.values(this.games).map(game => {
            const players = Object.values(game.players).map(player => {
                return {
                    name: player.name,
                    left: player.left,
                    disconnected: player.disconnected,
                    id: player.id
                };
            });

            const spectators = Object.values(game.spectators).map(spectator => {
                return {
                    name: spectator.name,
                    id: spectator.id
                };
            });

            return {
                name: game.name,
                players: players,
                spectators: spectators,
                id: game.id,
                started: game.started,
                node: game.node ? game.node.identity : 'None',
                startedAt: game.createdAt
            };
        });

        const nodes = this.router.getNodeStatus();

        return {
            games: games,
            nodes: nodes,
            socketCount: Object.values(this.sockets).length,
            userCount: Object.values(this.users).length
        };
    }

    // Helpers
    findGameForUser(user: string) {
        return Object.values(this.games).find(game => {
            if(game.spectators[user]) {
                return true;
            }

            const player = game.players[user];

            if(!player || player.left) {
                return false;
            }

            return true;
        });
    }

    getUserList() {
        let userList = Object.values(this.users).map(user => {
            return user.getShortSummary();
        });

        userList = ArrayHelpers.sortBy(userList, user => user.name.toLowerCase());

        return userList;
    }

    handshake(ioSocket: SocketIoSocket, next: (error?: Error) => void) {
        let versionInfo: moment.Moment | undefined;

        if(typeof ioSocket.handshake.query.token === 'string' && ioSocket.handshake.query.token !== 'undefined') {
            jwt.verify(ioSocket.handshake.query.token, requiredConfig(this.configService, 'secret'), (err, user: unknown) => {
                const userId = jwtUserId(user);
                if(err || !userId) {
                    ioSocket.emit('authfailed');
                    return;
                }

                this.userService.getUserById(userId).then(dbUser => {
                    const socket = this.sockets[ioSocket.id];
                    if(!socket) {
                        logger.error('Tried to authenticate socket but could not find it');
                        return;
                    }

                    if(!dbUser || dbUser.disabled) {
                        ioSocket.disconnect();
                        return;
                    }

                    (ioSocket.request as SocketRequest).user = dbUser.getWireSafeDetails();
                    socket.user = dbUser;
                    this.users[dbUser.username] = socket.user;

                    this.doPostAuth(socket);
                }).catch(err => {
                    logger.error(err);
                });
            });
        }

        if(typeof ioSocket.handshake.query.version === 'string') {
            versionInfo = moment(ioSocket.handshake.query.version);
        }

        if(!versionInfo || !versionInfo.isValid() || versionInfo.isBefore(version)) {
            ioSocket.emit('banner', 'Your client version is out of date, please refresh or clear your cache to get the latest version');
        }

        next();
    }

    // Actions
    mapGamesToGameSummaries(games: PendingGame[]) {
        return games.map(game => serialize(game.getSummary()))
            // Preserve underscore's ordering: absent started first after reverse,
            // followed by true and false; newest creation first within each group.
            .sort((a, b) => this.startedSortRank(b.started) - this.startedSortRank(a.started)
                || b.createdAt.localeCompare(a.createdAt));
    }

    private startedSortRank(started?: boolean) {
        return started === undefined ? 2 : Number(started);
    }

    sendUserListFilteredWithBlockList(socket: Socket, userList: UserSummary[]) {
        let filteredUsers = userList;
        const user = socket.user;
        if(user) {
            filteredUsers = userList.filter(otherUser => {
                return !user.hasUserBlocked(otherUser);
            });
        }

        socket.send('users', filteredUsers);
    }

    broadcastUserMessage(user: User, message: 'newuser' | 'userleft') {
        for(const socket of Object.values(this.sockets)) {
            if(socket.user === user || (socket.user && socket.user.hasUserBlocked(user))) {
                continue;
            }

            socket.send(message, user.getShortSummary());
        }
    }

    broadcastGameMessage(message: 'newgame' | 'updategame' | 'removegame', games: PendingGame | PendingGame[]) {
        if(!Array.isArray(games)) {
            games = [games];
        }

        for(const socket of Object.values(this.sockets)) {
            if(!socket) {
                continue;
            }

            const filteredGames = Object.values(games).filter(game => game.isVisibleFor(socket.user));
            const gameSummaries = filteredGames.map(game => serialize(game.getSummary()));

            socket.send(message, gameSummaries);
        }
    }

    broadcastGameList(socket?: Socket) {
        let sockets: Record<string, Socket> = {};

        if(socket) {
            sockets[socket.id] = socket;
        } else {
            sockets = this.sockets;
        }

        for(const socket of Object.values(sockets)) {
            const filteredGames = Object.values(this.games).filter(game => game.isVisibleFor(socket.user));
            const gameSummaries = this.mapGamesToGameSummaries(filteredGames);
            socket.send('games', gameSummaries);
        }
    }

    broadcastUserList() {
        const users = this.getUserList();

        for(const socket of Object.values(this.sockets)) {
            this.sendUserListFilteredWithBlockList(socket, users);
        }
    }

    sendGameState(game: PendingGame) {
        if(game.started) {
            return;
        }

        for(const player of Object.values(game.getPlayersAndSpectators())) {
            if(!this.sockets[player.id]) {
                logger.info('Wanted to send to ', player.id, ' but have no socket');
                continue;
            }

            this.sockets[player.id].send('gamestate', game.getSummary(player.name));
        }
    }

    clearGamesForNode(nodeName: string) {
        for(const game of Object.values(this.games)) {
            if(game.node && game.node.identity === nodeName) {
                delete this.games[game.id];
            }
        }

        this.broadcastGameList();
    }

    clearStalePendingGames() {
        const timeout = 15 * 60 * 1000;
        const staleGames = Object.values(this.games).filter(game => !game.started && Date.now() - game.createdAt.getTime() > timeout);

        for(const game of staleGames) {
            logger.info('closed pending game', game.id, 'due to inactivity');
            delete this.games[game.id];
        }

        if(staleGames.length > 0) {
            this.broadcastGameMessage('removegame', staleGames);
        }
    }

    sendFilteredMessages(socket: Socket) {
        this.messageService.getLastMessages().then(messages => {
            const messagesToSend = this.filterMessages(messages, socket);
            socket.send('lobbymessages', messagesToSend.reverse());
        }).catch(err => logger.error(err));
    }

    filterMessages(messages: LobbyMessageData[], socket: Socket) {
        const user = socket.user;
        if(!user) {
            return messages;
        }

        return messages.filter(message => {
            return !user.hasUserBlocked(message.user);
        });
    }

    // Events
    onConnection(ioSocket: SocketIoSocket) {
        const socket = new Socket(ioSocket, { configService: this.configService });

        socket.registerEvent('lobbychat', this.onLobbyChat.bind(this));
        socket.registerEvent('newgame', this.onNewGame.bind(this));
        socket.registerEvent('joingame', this.onJoinGame.bind(this));
        socket.registerEvent('leavegame', this.onLeaveGame.bind(this));
        socket.registerEvent('watchgame', this.onWatchGame.bind(this));
        socket.registerEvent('startgame', this.onStartGame.bind(this));
        socket.registerEvent('chat', this.onPendingGameChat.bind(this));
        socket.registerEvent('selectdeck', this.onSelectDeck.bind(this));
        socket.registerEvent('connectfailed', this.onConnectFailed.bind(this));
        socket.registerEvent('removegame', this.onRemoveGame.bind(this));
        socket.registerEvent('clearsessions', this.onClearSessions.bind(this));
        socket.registerEvent('getnodestatus', this.onGetNodeStatus.bind(this));
        socket.registerEvent('togglenode', this.onToggleNode.bind(this));
        socket.registerEvent('restartnode', this.onRestartNode.bind(this));
        socket.registerEvent('motd', this.onMotdChange.bind(this));

        socket.on('authenticate', this.onAuthenticated.bind(this));
        socket.on('disconnect', this.onSocketDisconnected.bind(this));

        this.sockets[ioSocket.id] = socket;

        if(socket.user) {
            this.users[socket.user.username] = socket.user;

            this.broadcastUserMessage(socket.user, 'newuser');
        }

        this.sendUserListFilteredWithBlockList(socket, this.getUserList());
        this.sendFilteredMessages(socket);
        this.broadcastGameList(socket);

        this.messageService.getMotdMessage().then(message => {
            if(message) {
                socket.send('motd', message[0]);
            }
        }).catch(err => {
            logger.error(err);
        });

        if(!socket.user) {
            return;
        }

        const game = this.findGameForUser(socket.user.username);
        if(game && game.started) {
            this.sendHandoff(socket, game.node, game.id);
        }
    }

    doPostAuth(socket: Socket) {
        const user = socket.user;

        if(!user) {
            return;
        }

        this.broadcastUserMessage(user, 'newuser');
        this.sendFilteredMessages(socket);
        this.sendUserListFilteredWithBlockList(socket, this.getUserList());

        const game = this.findGameForUser(user.username);
        if(game && game.started) {
            this.sendHandoff(socket, game.node, game.id);
        }
    }

    onAuthenticated(socket: Socket, user: Serialized<UserData>) {
        if(socket.user) {
            return;
        }

        if(!user._id) {
            return;
        }
        return this.userService.getUserById(user._id).then(dbUser => {
            if(!dbUser || dbUser.disabled || this.sockets[socket.id] !== socket) {
                return;
            }
            this.users[dbUser.username] = dbUser;
            socket.user = dbUser;

            this.doPostAuth(socket);
        }).catch(err => {
            logger.error(err);
        });
    }

    onSocketDisconnected(socket: Socket, reason: string) {
        if(!socket || this.sockets[socket.id] !== socket) {
            return;
        }

        delete this.sockets[socket.id];

        if(!socket.user) {
            return;
        }

        if(!Object.values(this.sockets).some(other => other.user?.username === socket.user?.username)) {
            this.broadcastUserMessage(socket.user, 'userleft');
            delete this.users[socket.user.username];
        }

        logger.info(`user '${socket.user.username}' disconnected from the lobby: ${reason}`);

        const game = this.findGameForUser(socket.user.username);
        if(!game || game.getPlayerOrSpectator(socket.user.username)?.id !== socket.id) {
            return;
        }

        game.disconnect(socket.user.username);

        if(game.isEmpty()) {
            this.broadcastGameMessage('removegame', game);
            delete this.games[game.id];
        } else {
            this.broadcastGameMessage('updategame', game);
            this.sendGameState(game);
        }
    }

    onNewGame(socket: AuthenticatedSocket, gameDetails: NewGameRequest) {
        const existingGame = this.findGameForUser(socket.user.username);
        if(existingGame) {
            return;
        }

        if(gameDetails.quickJoin) {
            const sortedGames = ArrayHelpers.sortBy(Object.values(this.games), game => game.createdAt);
            const gameToJoin = sortedGames.find(game => !game.started && game.gameType === gameDetails.gameType && Object.values(game.players).length < 2 && !game.password);

            if(gameToJoin) {
                const message = gameToJoin.join(socket.id, socket.user);
                if(message) {
                    socket.send('passworderror', message);

                    return;
                }

                socket.joinChannel(gameToJoin.id);

                this.sendGameState(gameToJoin);

                this.broadcastGameMessage('updategame', gameToJoin);

                return;
            }
        }

        const restrictedListsResult = this.cardService.getRestrictedList().then(lists => lists.filter(
            (list): list is RestrictedListData => typeof list.name === 'string'));
        const eventResult = gameDetails.eventId === 'none' ? Promise.resolve<import('./types/cards.js').EventData>({ _id: 'none' }) : this.eventService.getEventById(gameDetails.eventId);

        return Promise.all([eventResult, restrictedListsResult]).then(([event, restrictedLists]) => {
            if(!event) {
                logger.warn('Requested game event was not found'); return;
            }
            const defaultRestrictedList = restrictedLists[0];
            let restrictedList;

            //when there is no event chosen for the game, use the restricted list that was chosen or the default restricted list (first one in the list)
            if(gameDetails.eventId === 'none') {
                restrictedList = restrictedLists.find(restrictedList => restrictedList._id === gameDetails.restrictedListId) || defaultRestrictedList;
            //when there is an event chosen for the game, check if the event uses a custom or a default restricted list
            } else {
                if(event.useDefaultRestrictedList && event.defaultRestrictedList) {
                    restrictedList = restrictedLists.find(restrictedList => restrictedList.name === event.defaultRestrictedList) || defaultRestrictedList;
                } else {
                    restrictedList = restrictedLists.find(restrictedList => restrictedList.name === event.name) || defaultRestrictedList;
                }
            }

            const game = new PendingGame(socket.user, {event, restrictedList, ...gameDetails});
            game.newGame(socket.id, socket.user, gameDetails.password);

            socket.joinChannel(game.id);
            this.sendGameState(game);

            this.games[game.id] = game;
            this.broadcastGameMessage('newgame', game);
        });
    }

    onJoinGame(socket: AuthenticatedSocket, gameId: string, password?: string | null) {
        const existingGame = this.findGameForUser(socket.user.username);
        if(existingGame) {
            return;
        }

        const game = this.games[gameId];
        if(!game) {
            return;
        }

        const message = game.join(socket.id, socket.user, password);
        if(message) {
            socket.send('passworderror', message);
            return;
        }

        socket.joinChannel(game.id);

        this.sendGameState(game);
        this.broadcastGameMessage('updategame', game);
    }

    onStartGame(socket: AuthenticatedSocket, gameId: string) {
        const game = this.games[gameId];

        if(!game || game.started) {
            return;
        }

        if(Object.values(game.getPlayers()).some(player => {
            return !player.deck;
        }) || (game.gameType === 'solo' && !game.soloPlayer?.deck)) {
            return;
        }

        if(!game.isOwner(socket.user.username)) {
            return;
        }

        const gameNode = this.router.startGame(game);
        if(!gameNode) {
            return;
        }

        game.node = gameNode;
        game.started = true;

        this.broadcastGameMessage('updategame', game);

        for(const player of Object.values(game.getPlayersAndSpectators())) {
            const socket = this.sockets[player.id];

            if(!socket || !socket.user) {
                logger.error(`Wanted to handoff to ${player.name}, but couldn't find a socket`);
                continue;
            }

            this.sendHandoff(socket, gameNode, game.id);
        }
    }

    sendHandoff(socket: Socket, gameNode: GameNode | undefined, gameId: string) {
        if(!socket.user || !gameNode) {
            return;
        }
        // A browser reload creates a new lobby connection. Keep the participant
        // tied to that socket so rematches and later handoffs reach the user.
        const participant = this.games[gameId]?.getPlayerOrSpectator(socket.user.username);
        if(participant) {
            participant.id = socket.id;
        }
        const authToken = jwt.sign(socket.user.getWireSafeDetails(), requiredConfig(this.configService, 'secret'), { expiresIn: '5m' });

        socket.send('handoff', {
            address: gameNode.address,
            port: gameNode.port,
            protocol: gameNode.protocol,
            name: gameNode.identity,
            authToken: authToken,
            gameId: gameId
        });
    }

    onWatchGame(socket: AuthenticatedSocket, gameId: string, password?: string | null) {
        const existingGame = this.findGameForUser(socket.user.username);
        if(existingGame) {
            return;
        }

        const game = this.games[gameId];
        if(!game) {
            return;
        }

        const message = game.watch(socket.id, socket.user, password);
        if(message) {
            socket.send('passworderror', message);

            return;
        }

        socket.joinChannel(game.id);

        if(game.started) {
            this.router.addSpectator(game, socket.user.getDetails());
            this.sendHandoff(socket, game.node, game.id);
        } else {
            this.sendGameState(game);
        }
    }

    onLeaveGame(socket: AuthenticatedSocket) {
        const game = this.findGameForUser(socket.user.username);
        if(!game) {
            return;
        }

        game.leave(socket.user.username);
        socket.send('cleargamestate');
        socket.leaveChannel(game.id);

        if(game.isEmpty()) {
            this.broadcastGameMessage('removegame', game);
            delete this.games[game.id];
        } else {
            this.broadcastGameMessage('updategame', game);
            this.sendGameState(game);
        }
    }

    onPendingGameChat(socket: AuthenticatedSocket, message: string) {
        const game = this.findGameForUser(socket.user.username);
        if(!game) {
            return;
        }

        game.chat(socket.user.username, message);
        this.sendGameState(game);
    }

    async onLobbyChat(socket: AuthenticatedSocket, message: string) {
        if(Date.now() - Number(socket.user.registered) < Number(this.configService.getValue('minLobbyChatTime')) * 1000) {
            socket.send('nochat');
            return;
        }

        const chatMessage = { user: socket.user.getShortSummary(), message: message, time: new Date() };
        const newMessage = await this.messageService.addMessage(chatMessage);
        for(const s of Object.values(this.sockets)) {
            if(s.user && s.user.hasUserBlocked(socket.user)) {
                continue;
            }

            s.send('lobbychat', newMessage);
        }
    }

    onSelectDeck(socket: AuthenticatedSocket, gameId: string, deckId: string, forSolo?: boolean | null) {
        const game = this.games[gameId];
        if(!game) {
            return Promise.reject('Game not found');
        }

        return Promise.all([this.cardService.getAllCards(), this.cardService.getAllPacks(), this.deckService.getById(deckId)])
            .then(results => {
                const [cards, packs, deck] = results;
                if(!cards || !packs || !deck) {
                    throw new Error('Deck or card data was not found');
                }
                const formattedDeck = formatDeckAsFullCards(deck, { cards: cards });

                formattedDeck.status = validateDeck(formattedDeck, { packs: packs, restrictedLists: [game.restrictedList], includeExtendedStatus: false });

                game.selectDeck(socket.user.username, formattedDeck, forSolo);

                this.sendGameState(game);
            })
            .catch(err => {
                logger.info(err);

                return;
            });
    }

    onConnectFailed(socket: AuthenticatedSocket) {
        const game = this.findGameForUser(socket.user.username);
        if(!game) {
            return;
        }

        logger.info(`user '${socket.user.username}' failed to handoff to game server`);
        this.router.notifyFailedConnect(game, socket.user.username);
    }

    onRemoveGame(socket: AuthenticatedSocket, gameId: string) {
        if(!socket.user.permissions.canManageGames) {
            return;
        }

        const game = this.games[gameId];
        if(!game) {
            return;
        }

        logger.info(socket.user.username, 'closed game', game.id, '(' + game.name + ') forcefully');

        if(!game.started) {
            delete this.games[game.id];
        } else {
            this.router.closeGame(game);
        }
    }

    onGetNodeStatus(socket: AuthenticatedSocket) {
        if(!socket.user.permissions.canManageNodes) {
            return;
        }

        socket.send('nodestatus', this.router.getNodeStatus());
    }

    onToggleNode(socket: AuthenticatedSocket, node: string) {
        if(!socket.user.permissions.canManageNodes) {
            return;
        }

        this.router.toggleNode(node);

        socket.send('nodestatus', this.router.getNodeStatus());
    }

    onRestartNode(socket: AuthenticatedSocket, node: string) {
        if(!socket.user.permissions.canManageNodes) {
            return;
        }

        this.router.restartNode(node);

        socket.send('nodestatus', this.router.getNodeStatus());
    }

    onMotdChange(socket: AuthenticatedSocket, motd?: MotdWrite | null) {
        if(!socket.user.permissions.canManageMotd) {
            return;
        }

        const newMotd: MotdWrite = motd && motd.message ? {
            message: motd.message,
            motdType: motd.motdType,
            user: socket.user.getShortSummary(),
            time: new Date()
        } : {};

        this.messageService.setMotdMessage(newMotd).then(() => {
            this.io.emit('motd', { message: newMotd.message, motdType: newMotd.motdType });
        }).catch(err => {
            logger.error(err);
        });
    }

    // router Events
    onGameClosed(gameId: string) {
        const game = this.games[gameId];

        if(!game) {
            return;
        }

        delete this.games[gameId];
        this.broadcastGameMessage('removegame', game);
    }

    onGameRematch(oldGame: SavedGameDto) {
        const gameId = oldGame.gameId;
        const game = this.games[gameId];

        if(!game) {
            return;
        }

        delete this.games[gameId];
        this.broadcastGameMessage('removegame', game);

        const newGame = new PendingGame(game.owner, {
            name: game.name,
            event: game.event,
            restrictedList: game.restrictedList,
            spectators: game.allowSpectators,
            showHand: game.showHand,
            gameType: game.gameType,
            useGameTimeLimit: game.useGameTimeLimit,
            gameTimeLimit: game.gameTimeLimit
        });
        newGame.rematch = true;

        const owner = game.getPlayerOrSpectator(game.owner.username);
        if(!owner) {
            logger.error('Tried to rematch but the owner wasn\'t in the game');
            return;
        }

        const socket = this.sockets[owner.id]; if(!socket || !socket.isAuthenticated() || !owner.deck?._id) {
            logger.error('Tried to rematch but the owner\'s socket has gone away');
            return;
        }

        this.games[newGame.id] = newGame;
        newGame.newGame(socket.id, socket.user);

        socket.joinChannel(newGame.id);
        this.sendGameState(newGame);

        const promises = [this.onSelectDeck(socket, newGame.id, owner.deck._id.toString())];
        if(game.soloPlayer?.deck?._id) {
            promises.push(this.onSelectDeck(socket, newGame.id, game.soloPlayer.deck._id.toString(), true));
        }

        for(const player of Object.values(game.getPlayers()).filter(player => player.name !== newGame.owner.username)) {
            const socket = this.sockets[player.id];

            if(!socket || !socket.isAuthenticated() || !player.deck?._id) {
                logger.warn(`Tried to add ${player.name} to a rematch but couldn't find their socket`);
                continue;
            }

            newGame.join(socket.id, player.user);
            promises.push(this.onSelectDeck(socket, newGame.id, player.deck._id.toString()));
        }

        for(const spectator of game.getSpectators()) {
            const socket = this.sockets[spectator.id];

            if(!socket || !socket.isAuthenticated()) {
                logger.warn(`Tried to add ${spectator.name} to spectate a rematch but couldn't find their socket`);
                continue;
            }

            newGame.watch(socket.id, spectator.user);
        }

        // Set the password after everyone has joined, so we don't need to worry about overriding the password, or storing it unencrypted/hashed
        newGame.password = game.password;

        const ready = Promise.all(promises).then(() => {
            this.onStartGame(socket, newGame.id);
        }).catch(err => logger.error(err));

        this.broadcastGameMessage('newgame', newGame);
        return ready;
    }

    onPlayerLeft(gameId: string, player: string) {
        const game = this.games[gameId];

        if(!game) {
            return;
        }

        game.leave(player);

        if(game.isEmpty()) {
            this.broadcastGameMessage('removegame', game);
            delete this.games[gameId];
        } else {
            this.broadcastGameMessage('updategame', game);
        }
    }

    onClearSessions(socket: AuthenticatedSocket, username: string) {
        this.userService.clearUserSessions(username).then(success => {
            if(!success) {
                logger.error(`Failed to clear sessions for user ${username}`, username);
                return;
            }

            const game = this.findGameForUser(username);

            if(game) {
                logger.info('closed game', game.id, '(' + game.name + ') forcefully due to clear session on', username);

                if(!game.started) {
                    delete this.games[game.id];
                } else {
                    this.router.closeGame(game);
                }
            }

            const socket = Object.values(this.sockets).find(socket => {
                return socket.user && socket.user.username === username;
            });

            if(socket) {
                socket.disconnect();
            }
        });
    }

    onBlocklistChanged(user: Pick<UserData, 'username' | 'blockList'>) {
        const updatedUser = this.users[user.username];

        if(!updatedUser) {
            return;
        }

        updatedUser.blockList = user.blockList || [];
    }

    onWorkerTimedOut(nodeName: string) {
        this.clearGamesForNode(nodeName);
    }

    onWorkerStarted(nodeName: string) {
        return Promise.all([this.cardService.getAllCards(), this.cardService.getAllPacks(), this.cardService.getRestrictedList()])
            .then(results => {
                const [cards, packs, restrictedList] = results;
                if(!cards || !packs) {
                    throw new Error('Worker card data was not found');
                }
                const lists = restrictedList.filter((list): list is RestrictedListData => typeof list.name === 'string');
                this.router.sendCommand(nodeName, 'CARDDATA', serialize({ cardData: cards, packData: packs, restrictedListData: lists }));
            }).catch(err => logger.error(err));
    }

    async onNodeReconnected(nodeName: string, games: GameSummaryDto[]) {
        const node = this.router.workers[nodeName];
        if(!node) {
            return;
        }
        try {
            for(const game of games) {
                const owner = game.players[game.owner];
                if(!owner || !userData(owner.user)) {
                    logger.error('Got a game without owner user data', game.owner);
                    continue;
                }
                const syncGame = new PendingGame(new User(owner.user), {
                    name: game.name, spectators: game.allowSpectators, event: game.event,
                    restrictedList: game.restrictedList, gameType: game.gameType, showHand: game.showHand,
                    useGameTimeLimit: game.useGameTimeLimit, gameTimeLimit: game.gameTimeLimit
                });
                syncGame.id = game.id;
                syncGame.node = node;
                syncGame.createdAt = new Date(game.startedAt || game.createdAt);
                syncGame.started = game.started;
                syncGame.password = game.password;
                for(const player of Object.values(game.players)) {
                    const user = userData(player.user) ? new User(player.user) : await this.userService.getUserByUsername(player.name);
                    if(!user) {
                        continue;
                    }
                    syncGame.players[player.name] = {
                        id: player.lobbyId || player.id, name: player.name, left: player.left,
                        owner: game.owner === player.name, user,
                        outfit: player.outfit ? { cardData: { code: player.outfit } } : undefined,
                        legend: player.legend ? { cardData: { code: player.legend } } : undefined
                    };
                }
                // Worker summaries deliberately omit spectator credentials.
                for(const player of game.spectators) {
                    const user = await this.userService.getUserByUsername(player.name);
                    if(user) {
                        syncGame.addSpectator(player.lobbyId || player.id, user);
                    }
                }
                this.games[syncGame.id] = syncGame;
            }
            for(const game of Object.values(this.games)) {
                if(game.node?.identity === nodeName && !games.some(nodeGame => nodeGame.id === game.id)) {
                    delete this.games[game.id];
                }
            }
            this.broadcastGameList();
        } catch(err) {
            logger.error(err);
        }
    }

    close() {
        clearInterval(this.timer);
        if(this.ownsRouter) {
            this.router.close();
        }
        if(this.ownsIo) {
            this.io.close();
        }
    }
}
export = Lobby;
