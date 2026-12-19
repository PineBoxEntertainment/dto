import { EventEmitter } from 'node:events';
import http = require('node:http');
import jwt = require('jsonwebtoken');
import { ObjectId } from 'mongodb';
import type { IMonkManager } from 'monk';
import type { SocketIoSocket } from '../../../server/types/socket.js';
import type { DeckData } from '../../../server/types/deck.js';
import type { GameSummaryDto } from '../../../server/types/protocol.js';
import type { ZmqTransport } from '../../../server/communication/zmqTransport.js';
import Lobby = require('../../../server/lobby.js');
import PendingGame = require('../../../server/pendinggame.js');
import GameServer = require('../../../server/gamenode/gameserver.js');
import GameRouter = require('../../../server/gamerouter.js');
import Socket = require('../../../server/socket.js');
import User = require('../../../server/models/User.js');
import ConfigService = require('../../../server/services/ConfigService.js');
import MessageService = require('../../../server/services/MessageService.js');
import UserService = require('../../../server/services/UserService.js');
import CardService = require('../../../server/services/CardService.js');
import DeckService = require('../../../server/services/DeckService.js');
import EventService = require('../../../server/services/EventService.js');
import Game = require('../../../server/game/game.js');
import logger = require('../../../server/log.js');
import { serialize } from '../../../server/communication/serialize.js';
import { startGame, gameSummary } from '../../../server/communication/validation.js';
import release = require('../../../version.js');

const secret = 'orchestration-test-secret';
function user(name = 'Alice') {
    return new User({_id:new ObjectId(), username:name, email:name + '@example.com', verified:true, registered:new Date(0)});
}
function deck(): DeckData {
    return {_id:new ObjectId(), name:'Test deck', outfit:{code:'01001', title:'Outfit', type:'Outfit', type_code:'outfit'}, drawCards:[]};
}
// Only the native methods/fields used by the wrapper are needed in this fixture.
function socketFor(account: User, id = 'socket1') {
    const raw = Object.assign(new EventEmitter(), {id, request:{user:account.getWireSafeDetails()},
        handshake:{query:{}}, join:jasmine.createSpy('join'), leave:jasmine.createSpy('leave'), disconnect:jasmine.createSpy('disconnect')});
    const socket = new Socket(raw as unknown as SocketIoSocket);
    socket.user = account;
    if(!socket.isAuthenticated()) {
        throw new Error('Invalid socket fixture');
    }
    return Object.assign(socket, {sent:spyOn(socket, 'send')});
}

describe('Typed pending-game orchestration', () => {
    it('rejects missing and wrong passwords without throwing, and transfers ownership when the owner leaves', () => {
        const owner = user(), other = user('Bob');
        const game = new PendingGame(owner, {name:'Protected', spectators:true});
        game.newGame('one', owner, 'password');
        expect(game.join('two', other, null)).toBe('Incorrect game password');
        expect(game.watch('two', other)).toBe('Incorrect game password');
        expect(game.getPlayerByName('Bob')).toBeUndefined();
        game.join('two', other, 'password');
        game.leave('Alice');
        expect(game.owner).toBe(other); expect(game.isOwner('Bob')).toBe(true);
    });
    it('rejects spectating disabled games even when the caller has no callback', () => {
        const game = new PendingGame(user(), {name:'Private'});
        expect(game.watch('viewer', user('Viewer'))).toBe('Join not permitted');
        expect(game.getSpectators()).toEqual([]);
    });
    it('keeps Dates and IDs local and serializes valid rematch/password data without login secrets', () => {
        const owner = new User({_id:new ObjectId(), username:'Alice', email:'a@example.com', password:'hash', tokens:[]});
        const game = new PendingGame(owner, {name:'Rematch', gameType:'casual'});
        game.newGame('one', owner, 'password'); game.selectDeck('Alice', deck()); game.rematch = true;
        const local = game.getStartGameDetails(), wire:unknown = serialize(local);
        expect(local.createdAt instanceof Date).toBe(true);
        expect(startGame(wire)).toBe(true);
        if(!startGame(wire)) {
            return;
        }
        expect(wire.rematch).toBe(true); expect(wire.password).toBe(game.password);
        expect(wire.password).not.toBe('password');
        expect(Object.hasOwn(wire.owner, 'password')).toBe(false); expect(Object.hasOwn(wire.owner, 'tokens')).toBe(false);
        expect(wire.players.Alice.deck?._id).toEqual(jasmine.any(String));
    });
    it('hides the other player deck name and excludes left players from public summaries', () => {
        const owner = user(), other = user('Bob'), game = new PendingGame(owner, {name:'Privacy'});
        game.newGame('one', owner); game.join('two', other); game.selectDeck('Alice', deck()); game.selectDeck('Bob', deck());
        expect(game.getSummary('Alice').players.Alice.deck.name).toBe('Test deck');
        expect(game.getSummary('Alice').players.Bob.deck.name).toBeUndefined();
        expect(game.getSummary().players.Alice.deck).toEqual({});
        game.started = true; game.leave('Bob');
        expect(game.getSummary().players.Bob).toBeUndefined(); expect(game.isEmpty()).toBe(false);
    });
});

describe('Typed lobby orchestration', () => {
    let lobby: Lobby, router: GameRouter, config: ConfigService, lookup: jasmine.Spy, send: jasmine.Spy;
    let account: User, socket: ReturnType<typeof socketFor>;
    beforeEach(() => {
        spyOn(logger, 'error'); spyOn(logger, 'info'); spyOn(logger, 'warn');
        config = new ConfigService(); spyOn(config, 'getValue').and.callFake((key:string) => key === 'secret' ? secret : key === 'workerTimeout' ? 1 : 6000);
        const db = {get:() => ({})} as unknown as IMonkManager;
        const userService = new UserService(db, config);
        lookup = spyOn(userService, 'getUserById');
        const transport = {identity:'router', linger:0, closed:false, bind:() => undefined, connect:() => undefined, send:jasmine.createSpy('send'),
            monitor:() => undefined, close:() => undefined, on:() => undefined} satisfies ZmqTransport;
        send = transport.send;
        router = new GameRouter({transport, configService:config, gameService:{create:state => Promise.resolve({...state, _id:'stored'}),
            update:() => Promise.resolve({ok:1, n:1, nModified:1})}});
        router.workers.node1 = {identity:'node1', address:'localhost', port:5000, protocol:'http', version:'test', numGames:0};
        const cards = new CardService(db), decks = new DeckService(db), messages = new MessageService(db);
        const selected = deck();
        spyOn(cards, 'getAllCards').and.returnValue(Promise.resolve({'01001':selected.outfit}));
        spyOn(cards, 'getAllPacks').and.returnValue(Promise.resolve([]));
        spyOn(cards, 'getRestrictedList').and.returnValue(Promise.resolve([{_id:'default', name:'Default', banned:[], restricted:[]}]));
        spyOn(decks, 'getById').and.returnValue(Promise.resolve(selected));
        spyOn(messages, 'getLastMessages').and.returnValue(Promise.resolve([]));
        lobby = new Lobby(http.createServer(), {configService:config, router, userService, cardService:cards, deckService:decks,
            messageService:messages, eventService:new EventService(db)});
        account = user(); socket = socketFor(account); lobby.sockets[socket.id] = socket;
    });
    afterEach(() => {
        lobby.close(); router.close();
    });
    it('accepts matching and newer client dates while warning missing, invalid and stale clients', () => {
        for(const clientVersion of [release.releaseDate, '2999-01-01', '2000-01-01', 'invalid', undefined]) {
            const emit = jasmine.createSpy('emit');
            const next = jasmine.createSpy('next');
            const raw = {handshake: {query: {version: clientVersion}}, emit} as unknown as SocketIoSocket;
            lobby.handshake(raw, next);
            expect(next.calls.count()).toBe(1);
            expect(emit.calls.count()).toBe(clientVersion === release.releaseDate || clientVersion === '2999-01-01' ? 0 : 1);
            if(emit.calls.count()) {
                expect(emit.calls.mostRecent().args[0]).toBe('banner');
            }
        }
    });
    async function create(gameType = 'casual') {
        await lobby.onNewGame(socket, {name:'Orchestration', eventId:'none', gameType, spectators:true, password:'password'});
        return Object.values(lobby.games)[0];
    }
    it('selects a deck, starts a game and signs a valid handoff while rejecting nonowners', async () => {
        const game = await create(); await lobby.onSelectDeck(socket, game.id, 'deck1');
        lobby.onStartGame(socketFor(user('Bob'), 'two'), game.id); expect(send).not.toHaveBeenCalled();
        lobby.onStartGame(socket, game.id);
        expect(game.started).toBe(true); expect(game.node?.identity).toBe('node1');
        const outgoing = JSON.parse(send.calls.mostRecent().args[0][2]); expect(startGame(outgoing.arg)).toBe(true);
        const handoff = socket.sent.calls.allArgs().find(args => args[0] === 'handoff')!;
        const claims = jwt.verify(handoff[1].authToken, secret) as jwt.JwtPayload;
        expect(claims.username).toBe('Alice'); expect(claims.exp! - claims.iat!).toBe(300);
        expect(Object.hasOwn(claims, 'password')).toBe(false);
    });
    it('waits for both human and automaton decks before starting Solo', async () => {
        const game = await create('solo'); await lobby.onSelectDeck(socket, game.id, 'human');
        lobby.onStartGame(socket, game.id); expect(send).not.toHaveBeenCalled();
        await lobby.onSelectDeck(socket, game.id, 'automaton', true); lobby.onStartGame(socket, game.id);
        expect(game.started).toBe(true); expect(send).toHaveBeenCalled();
    });
    it('preserves name, rules, hashed password and selected decks through a rematch', async () => {
        const game = await create(); await lobby.onSelectDeck(socket, game.id, 'deck1'); game.started = true;
        await lobby.onGameRematch({gameId:game.id, players:[]});
        const next = Object.values(lobby.games)[0];
        expect(next.id).not.toBe(game.id); expect(next.name).toBe(game.name); expect(next.password).toBe(game.password);
        expect(next.rematch).toBe(true); expect(next.started).toBe(true);
        const outgoing = JSON.parse(send.calls.mostRecent().args[0][2]);
        expect(startGame(outgoing.arg)).toBe(true); expect(outgoing.arg.rematch).toBe(true);
    });
    it('keeps a pending game when an older lobby connection times out', async () => {
        const game = await create();
        const previous = socketFor(socket.user, 'previous');
        lobby.sockets[previous.id] = previous;
        lobby.onSocketDisconnected(previous, 'ping timeout');
        expect(lobby.games[game.id]).toBe(game);
        expect(game.getPlayerOrSpectator(socket.user.username)?.id).toBe(socket.id);
        expect(lobby.sockets[previous.id]).toBeUndefined();
    });
    it('updates the lobby socket ID on authentication after a reload so the owner can rematch', async () => {
        const game = await create(); await lobby.onSelectDeck(socket, game.id, 'deck1'); game.started = true; game.node = router.workers.node1;
        lobby.onSocketDisconnected(socket, 'reload');
        const replacement = socketFor(account, 'replacement'); (replacement as Socket).user = undefined;
        lobby.sockets[replacement.id] = replacement;
        lookup.and.returnValue(Promise.resolve(account));
        await lobby.onAuthenticated(replacement, serialize(account.getWireSafeDetails()));
        expect(game.players.Alice.id).toBe('replacement');
        await lobby.onGameRematch({gameId:game.id, players:[]});
        expect(Object.values(lobby.games)[0].started).toBe(true); expect(send).toHaveBeenCalled();
    });
    it('loads current database permissions and ignores deleted/disabled users and stale authentication responses', async () => {
        (socket as Socket).user = undefined;
        const claims = serialize(account.getWireSafeDetails());
        for(const unavailable of [undefined, new User({...account.getDetails(), disabled:true})]) {
            lookup.and.returnValue(Promise.resolve(unavailable)); await lobby.onAuthenticated(socket, claims);
            expect(socket.user).toBeUndefined(); expect(lobby.users.Alice).toBeUndefined();
        }
        const current = new User({...account.getDetails(), permissions:{canManageNodes:true}});
        lookup.and.returnValue(Promise.resolve(current)); await lobby.onAuthenticated(socket, claims);
        expect(socket.user).toBe(current); expect(socket.user?.permissions.canManageNodes).toBe(true);
        (socket as Socket).user = undefined;
        const waiting = lobby.onAuthenticated(socket, claims); delete lobby.sockets[socket.id]; await waiting;
        expect(socket.user).toBeUndefined();
    });
    it('cleans up stale pending games without removing running games', async () => {
        const stale = await create(); stale.createdAt = new Date(Date.now() - 16 * 60 * 1000);
        const running = new PendingGame(account, {name:'Running'}); running.started = true; running.createdAt = stale.createdAt;
        lobby.games[running.id] = running; lobby.clearStalePendingGames();
        expect(lobby.games[stale.id]).toBeUndefined(); expect(lobby.games[running.id]).toBe(running);
    });
    it('preserves pending/running game list order and newest games within each group', () => {
        const older = new PendingGame(account, {name:'Older'}), newer = new PendingGame(account, {name:'Newer'});
        older.createdAt = new Date(0); newer.createdAt = new Date(1000);
        const running = new PendingGame(account, {name:'Running'}); running.started = true;
        expect(lobby.mapGamesToGameSummaries([older, running, newer]).map(game => game.name)).toEqual(['Newer', 'Older', 'Running']);
    });
    it('restores worker games with Date values, lobby socket IDs and spectators loaded from the database', async () => {
        const spectator = user('Viewer'); spyOn(lobby.userService, 'getUserByUsername').and.returnValue(Promise.resolve(spectator));
        const pending = await create(); await lobby.onSelectDeck(socket, pending.id, 'deck1');
        const engine = new Game(serialize(pending.getStartGameDetails()));
        const report:unknown = serialize({...engine.getSummary(undefined, {fullData:true}), password:pending.password, started:true,
            startedAt:new Date(), spectators:[{id:'node-viewer', lobbyId:'lobby-viewer', name:'Viewer'}]});
        expect(gameSummary(report)).toBe(true); if(!gameSummary(report)) {
            return;
        }
        report.players.Alice.lobbyId = 'original-lobby';
        await lobby.onNodeReconnected('node1', [report]);
        const restored = lobby.games[pending.id];
        expect(restored.createdAt instanceof Date).toBe(true); expect(restored.players.Alice.id).toBe('original-lobby');
        expect(restored.spectators.Viewer.user.username).toBe('Viewer'); expect(restored.password).toBe(pending.password);
        await lobby.onNodeReconnected('node1', []); expect(lobby.games[pending.id]).toBeUndefined();
    });
    it('handles unknown requested events and failed card loading without unhandled promises', async () => {
        spyOn(lobby.eventService, 'getEventById').and.returnValue(Promise.resolve(null));
        await lobby.onNewGame(socket, {name:'Missing', eventId:'missing'}); expect(Object.values(lobby.games).length).toBe(0);
        lobby.cardService.getAllCards = () => Promise.resolve(undefined);
        await lobby.onWorkerStarted('node1'); expect(send).not.toHaveBeenCalled(); expect(logger.error).toHaveBeenCalled();
    });
});

describe('Typed game-node orchestration', () => {
    let server: GameServer, send: jasmine.Spy;
    beforeEach(() => {
        spyOn(logger, 'error'); spyOn(logger, 'info');
        send = jasmine.createSpy('send').and.returnValue(true);
        // Transport registration is inert here; real ZeroMQ tests live in transport.spec.ts.
        const transport = {on:jasmine.createSpy('on'), send, close:() => undefined};
        server = new GameServer({zmqSocket:transport, listen:false});
    });
    afterEach(() => server.close());
    function gameWithPlayer() {
        const account = user(), socket = socketFor(account);
        const pending = new PendingGame(account, {name:'Node game', spectators:true}); pending.newGame(socket.id, account); pending.selectDeck('Alice', deck());
        // Use the real unchecked engine, with its one documented adapter boundary.
        const engine = new Game(serialize(pending.getStartGameDetails())) as unknown as NonNullable<ReturnType<GameServer['findGameForUser']>>;
        server.games[engine.id] = engine;
        return {socket, engine};
    }
    it('dispatches only supported, valid command tuples and continues/sends state', () => {
        const {socket, engine} = gameWithPlayer(); spyOn(engine, 'continue'); spyOn(server, 'sendGameState');
        const chat = spyOn(engine, 'chat');
        server.onGameMessage(socket, 'chat', 'Hello');
        expect(chat).toHaveBeenCalledWith('Alice', 'Hello'); expect(engine.continue).toHaveBeenCalled();
        // Model untyped/malicious callers without weakening the production signature.
        const unchecked = server.onGameMessage as (socket: Socket, ...args: unknown[]) => void;
        const initialise = spyOn(engine, 'initialise');
        unchecked.call(server, socket, 'initialise'); unchecked.call(server, socket, 'chat', 42);
        expect(initialise).not.toHaveBeenCalled(); expect(chat.calls.count()).toBe(1);
    });
    it('serializes real engine summaries and save data for the router', () => {
        const {engine} = gameWithPlayer(); engine.password = 'hashed';
        const snapshots:GameSummaryDto[] = []; server.onGameSync(games => snapshots.push(...games));
        expect(gameSummary(snapshots[0])).toBe(true); expect(snapshots[0].password).toBe('hashed');
        // Engine save data requires initialized outfit cards; provide the same data via the real selection method.
        engine.selectDeck('Alice', serialize(deck()));
        engine.initialise();
        server.gameWon(engine); expect(send.calls.mostRecent().args[0]).toBe('GAMEWIN');
        expect(send.calls.mostRecent().args[1].game.gameId).toBe(engine.id);
    });
    it('ignores disconnections from superseded sockets and preserves the original lobby ID across reconnects', () => {
        const {socket, engine} = gameWithPlayer(), player = engine.playersAndSpectators.Alice;
        player.id = 'newer'; spyOn(engine, 'disconnect');
        server.onSocketDisconnected(socket, 'late disconnect'); expect(engine.disconnect).not.toHaveBeenCalled();
        player.lobbyId = 'original-lobby';
        const native = socket.socket;
        server.onConnection(native);
        expect(player.lobbyId).toBe('original-lobby'); expect(player.id).toBe(socket.id);
    });
    it('catches thrown game commands and removes empty games', () => {
        const {socket, engine} = gameWithPlayer(); spyOn(engine, 'chat').and.throwError('Game failure');
        spyOn(server, 'sendGameState'); server.onGameMessage(socket, 'chat', 'Hello'); expect(logger.error).toHaveBeenCalled();
        spyOn(engine, 'isEmpty').and.returnValue(true); server.clearStaleAndFinishedGames();
        expect(server.games[engine.id]).toBeUndefined(); expect(send).toHaveBeenCalledWith('GAMECLOSED', {game:engine.id});
    });
});
