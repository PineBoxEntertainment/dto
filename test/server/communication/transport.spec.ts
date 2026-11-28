import GameRouter = require('../../../server/gamerouter.js');
import Socket = require('../../../server/socket.js');

import User = require('../../../server/models/User.js');
import ConfigService = require('../../../server/services/ConfigService.js');
import PendingGame = require('../../../server/pendinggame.js');
import Game = require('../../../server/game/game.js');
import logger = require('../../../server/log.js');
import Raven = require('raven');
import jwt = require('jsonwebtoken');
import { ObjectId } from 'mongodb';
import { Server as IoServer } from 'socket.io';
import http = require('node:http');
import type { AddressInfo } from 'node:net';
import type { ZmqTransport } from '../../../server/communication/zmqTransport.js';
import type { SocketIoSocket, SocketIoServer } from '../../../server/types/socket.js';
import type { GameNode } from '../../../server/types/protocol.js';
import * as v from '../../../server/communication/validation.js';
import { Router, Dealer } from 'zeromq';

function frames(message: unknown) {
    return [Buffer.alloc(0), Buffer.from(JSON.stringify(message))];
}
function details() {
    return new User({ _id: new ObjectId('507f1f77bcf86cd799439011'), username: 'Alice', email: 'alice@example.com', verified: true }).getDetails();
}
function startDetails() {
    return JSON.parse(JSON.stringify({ id: 'game1', name: 'Game', owner: details(), createdAt: new Date(), players: {}, spectators: {} })) as unknown;
}
function hello(games: unknown[] = []) {
    return { command: 'HELLO', arg: { version: 'test', address: 'localhost', port: '5000', protocol: 'http', games } };
}
function summary() {
    return { id: 'game1', name: 'Game', owner: 'Alice', createdAt: new Date().toISOString(), players: {}, spectators: [] };
}

describe('Communication payload validation', () => {
    it('accepts bounded numeric reaction timeouts and boolean switches with the correct value types', () => {
        for(const value of [0, 5, 10]) {
            expect(v.validateClientArguments('game', ['toggleTimerSetting', 'windowTimer', value])).toBe(true);
        }
        expect(v.validateClientArguments('game', ['toggleTimerSetting', 'actions', true])).toBe(true);
        for(const args of [['windowTimer', true], ['windowTimer', '5'], ['windowTimer', -1], ['windowTimer', 11], ['windowTimer', 1.5], ['actions', 5]]) {
            expect(v.validateClientArguments('game', ['toggleTimerSetting', ...args])).toBe(false);
        }
        const owner = details();
        const game = new Game({id:'timer-game', name:'Timer', owner, players:{Alice:{id:'alice', user:owner}}, spectators:{}});
        const player = game.getPlayerByName('Alice');
        if(!player) {
            throw new Error('Expected the test player');
        }
        game.toggleTimerSetting('Alice', 'windowTimer', 7);
        expect(player.timerSettings.windowTimer).toBe(7);
        game.toggleTimerSetting('Alice', 'windowTimer', false);
        expect(player.timerSettings.windowTimer).toBe(7);
        game.toggleTimerSetting('Alice', 'actions', false);
        expect(player.timerSettings.actions).toBe(false);
    });
    it('accepts real pending-game snapshots, including Date/ObjectId serialization and edited time-limit strings', () => {
        const user = new User({ _id: new ObjectId(), username: 'Alice', email: 'alice@example.com', registered: new Date(), verified: true });
        const pending = new PendingGame(user, { name: 'Real pending game', gameType: 'casual', spectators: true, gameTimeLimit: '55' });
        pending.newGame('socket1', user);
        pending.selectDeck('Alice', { name: 'Deck', outfit: { code: '01001', title: 'Outfit', type: 'Outfit', type_code: 'outfit' }, drawCards: [] });
        pending.addSpectator('spectator1', new User({ username: 'Viewer', email: 'viewer@example.com' }));
        const message = v.parseRouterMessage(frames({ command: 'STARTGAME', arg: pending.getStartGameDetails() }));
        expect(message.command).toBe('STARTGAME');
        if(message.command !== 'STARTGAME') {
            return;
        }
        expect(message.arg.gameTimeLimit).toBe('55'); expect(message.arg.owner._id).toEqual(jasmine.any(String));
        const game = new Game(message.arg);
        const actual: unknown = JSON.parse(JSON.stringify(game.getSummary(undefined, { fullData: true })));
        expect(v.gameSummary(actual)).toBe(true);
    });
    it('preserves the Solo player and short/custom deck formats', () => {
        const user = new User({ username: 'Alice', email: 'alice@example.com' });
        const pending = new PendingGame(user, { name: 'Solo', gameType: 'solo' });
        pending.newGame('socket1', user);
        pending.selectDeck('Alice', { name: 'Custom deck', outfit: { code: 'custom', title: 'Custom', type: 'Outfit', type_code: 'outfit', custom: true }, drawCards: [{card: {code:'custom2'}, count:1}] });
        expect(v.isRouterMessage(JSON.parse(JSON.stringify({ command: 'STARTGAME', arg: pending.getStartGameDetails() })))).toBe(true);
    });
    it('rejects malformed JSON, frames, unknown commands, and incorrect command payloads', () => {
        for(const raw of [[], [Buffer.from('{}')], [...frames({ command: 'PING' }), Buffer.alloc(0)], [Buffer.alloc(0), Buffer.from('{bad')]]) {
            expect(() => v.parseRouterMessage(raw)).toThrow();
        }
        for(const value of [null, [], {command:'__proto__'}, {command:'PING', arg:{}}, {command:'STARTGAME', arg:{id:'game1', players:[]}},
            {command:'CLOSEGAME', arg:{gameId:1}}, {command:'CARDDATA', arg:{cardData:{bad:{title:'missing-code'}}, packData:[], restrictedListData:[]}}]) {
            expect(v.isRouterMessage(value)).toBe(false);
        }
    });
    it('rejects nested worker payload errors, prototype keys, and reversed directions', () => {
        expect(v.isWorkerMessage(hello([summary()]))).toBe(true);
        expect(v.isWorkerMessage(hello([{...summary(), players: {Alice:{name:1}}}]))).toBe(false);
        expect(v.isWorkerMessage(hello([{...summary(), players: JSON.parse('{"__proto__":{}}')}]))).toBe(false);
        expect(v.isWorkerMessage({command:'CLOSEGAME', arg:{gameId:'game1'}})).toBe(false);
        expect(v.isRouterMessage(hello())).toBe(false);
        expect(v.isWorkerMessage({command:'GAMEWIN', arg:{game:{gameId:'game1', players:[{name:'Alice', outfit:42}]}}})).toBe(false);
    });
    it('accepts numeric and detailed Solo scores, fragments, legacy permissions, and extra fields', () => {
        const save = {gameId:'game1', players:[{name:'Alice', outfit:'Law Dogs'}]};
        for(const soloScore of [12, {totalCost:10, ghostRock:2, aboveCP:0, oppDead:1, myDead:0, numOfDays:3, finalScore:15}]) {
            expect(v.isWorkerMessage({command:'GAMEWIN', arg:{game:{...save, soloScore}}})).toBe(true);
        }
        const user = {username:'Alice', email:'alice@example.com', permissions:['legacy'], extra:'retained'};
        const game = {...summary(), messages:[{date:new Date().toISOString(), message:[{argType:'player', name:'Alice'}, ' uses ', {argType:'card', code:'01084', title:'Shotgun', type:'goods', uuid:'card-id'}]}],
            players:{Alice:{id:'socket1', name:'Alice', deck:{}, user}}};
        const parsed = v.parseWorkerMessage([Buffer.from('node1'), frames(hello([game]))[1]]);
        expect(parsed.command).toBe('HELLO'); expect(v.userData(user)).toBe(true);
    });
    it('validates the existing client event tuples and rejects unsupported engine dispatch', () => {
        expect(v.validateClientArguments('newgame', [{name:'Game', eventId:'none', gameTimeLimit:'55'}])).toBe(true);
        expect(v.validateClientArguments('selectdeck', ['game1', 'deck1', true])).toBe(true);
        expect(v.validateClientArguments('joingame', ['game1', undefined])).toBe(true);
        expect(v.validateClientArguments('joingame', ['game1', null])).toBe(true);
        expect(v.validateClientArguments('selectdeck', ['game1', 'deck1', null])).toBe(true);
        expect(v.validateClientArguments('game', ['drop', 'card1', 'play area', null, null])).toBe(true);
        expect(v.validateClientArguments('game', ['changeStat', 'ghostrock', 1, null])).toBe(true);
        expect(v.validateClientArguments('motd', [null])).toBe(true);
        for(const args of [['initialise'], ['constructor'], ['__proto__'], ['cardClicked', 42], ['drop', 'card1', {location:'hand'}], ['toggleTimerSetting', 'constructor', true], ['changeStat', 'ghostrock', '1']]) {
            expect(v.validateClientArguments('game', args)).toBe(false);
        }
        expect(v.validateClientArguments('game', ['menuButton', {card:'x'}, 'selectCard', 'prompt1'])).toBe(true);
        expect(v.validateClientArguments('game', ['menuItemClick', 'card1', {method:'useAbility', arg:0}])).toBe(true);
    });
});

describe('Typed game router', () => {
    let router: GameRouter, sent: jasmine.Spy, persisted: jasmine.Spy, created: jasmine.Spy;
    const now = 1000000;
    beforeEach(() => {
        spyOn(logger, 'info'); spyOn(logger, 'error');
        jasmine.clock().install(); jasmine.clock().mockDate(new Date(now));
        sent = jasmine.createSpy('send'); persisted = jasmine.createSpy('update').and.returnValue(Promise.resolve({}));
        created = jasmine.createSpy('create').and.returnValue(Promise.resolve({}));
        const transport = {identity:'router', linger:0, closed:false, bind:() => undefined, connect:() => undefined, send:sent, monitor:() => undefined, close:() => undefined, on:() => undefined} satisfies ZmqTransport;
        const configService = new ConfigService(); spyOn(configService, 'getValue').and.callFake((key:string) => key === 'workerTimeout' ? 1 : 6000);
        router = new GameRouter({transport, configService, gameService:{create:created, update:persisted}});
    });
    afterEach(() => {
        router.close(); jasmine.clock().uninstall();
    });
    function receive(message: unknown, identity = 'node1') {
        router.onMessage(Buffer.from(identity), frames(message)[1]);
    }
    function worker(identity = 'node1', overrides: Partial<GameNode> = {}) {
        const node: GameNode = {identity, address:'localhost', port:5000, protocol:'http', version:'test', numGames:0, ...overrides};
        router.workers[identity] = node; return node;
    }
    it('registers a fully initialized worker before notifying listeners and restores game counts on reconnect', () => {
        router.on('onWorkerStarted', id => {
            expect(router.workers[id]?.numGames).toBe(1);
        });
        receive(hello([summary()])); expect(router.workers.node1?.lastMessage).toBe(now);
        router.workers.node1!.disconnected = true; receive(hello([summary()]));
        expect(router.getNodeStatus()).toEqual([{name:'node1', numGames:1, status:'active', version:'test'}]);
    });
    it('ignores invalid traffic before changing worker liveness or persisting game data', () => {
        const node = worker('node1', {disconnected:true, lastMessage:1});
        for(const message of [null, {command:'GAMEWIN', arg:{game:{}}}, {command:'PONG', arg:{}}, {command:'UNKNOWN'}]) {
            receive(message);
        }
        expect(node.disconnected).toBe(true); expect(node.lastMessage).toBe(1); expect(persisted).not.toHaveBeenCalled();
        receive({command:'GAMEWIN', arg:{game:{gameId:'game1', players:[]}}}, 'unknown'); expect(persisted).not.toHaveBeenCalled();
    });
    it('selects the least loaded eligible node, treats absent capacity as unlimited, and toggles status', () => {
        worker('full', {numGames:2, maxGames:2}); worker('disabled', {disabled:true}); worker('down', {disconnected:true});
        const unlimited = worker('unlimited', {numGames:1}); worker('loaded', {numGames:2, maxGames:4});
        expect(router.getNextAvailableGameNode()).toBe(unlimited);
        expect(router.toggleNode('unlimited')).toBe(true); expect(router.getNextAvailableGameNode()?.identity).toBe('loaded');
        expect(router.enableNode('unlimited')).toBe(true); expect(router.disableNode('missing')).toBe(false);
    });
    it('starts games with validated serialized snapshots, persists save data, and does not count invalid starts', () => {
        const node = worker(); const game = {id:'game1', getStartGameDetails:startDetails, getSaveState:() => ({gameId:'game1', players:[]})};
        expect(router.startGame(game)).toBe(node); expect(node.numGames).toBe(1); expect(created).toHaveBeenCalled();
        expect(JSON.parse(sent.calls.mostRecent().args[0][2]).command).toBe('STARTGAME');
        expect(router.startGame({...game, getStartGameDetails:() => ({bad:true})})).toBeUndefined(); expect(node.numGames).toBe(1);
    });
    it('dispatches saves, rematches, closes and player departures with their different payload shapes', () => {
        const node = worker('node1', {numGames:3}); const save = {gameId:'game1', players:[]};
        const closed = jasmine.createSpy('closed'), left = jasmine.createSpy('left');
        router.on('onGameClosed', closed); router.on('onPlayerLeft', left);
        receive({command:'GAMEWIN', arg:{game:save}}); receive({command:'REMATCH', arg:{game:save}});
        receive({command:'PLAYERLEFT', arg:{gameId:'game1', game:save, player:'Alice', spectator:true}});
        receive({command:'PLAYERLEFT', arg:{gameId:'game1', game:save, player:'Alice', spectator:false}});
        receive({command:'GAMECLOSED', arg:{game:'game1'}});
        expect(persisted.calls.count()).toBe(3); expect(node.numGames).toBe(1);
        expect(closed).toHaveBeenCalledWith('game1'); expect(left).toHaveBeenCalledWith('game1', 'Alice');
    });
    it('sends command frames without changing wire names and catches asynchronous persistence failures', async () => {
        const node = worker(); const game = {id:'game1', node};
        router.closeGame(game); router.notifyFailedConnect(game, 'Alice'); router.restartNode('node1'); router.addSpectator(game, details());
        expect(sent.calls.allArgs().map(args => JSON.parse(args[0][2]).command)).toEqual(['CLOSEGAME', 'CONNECTFAILED', 'RESTART', 'SPECTATOR']);
        persisted.and.callFake(() => Promise.reject(new Error('db failure')));
        receive({command:'GAMEWIN', arg:{game:{gameId:'game1', players:[]}}}); await Promise.resolve();
        expect(logger.error).toHaveBeenCalled();
    });
    it('pings idle workers, clears pending pings on PONG, times out missing replies and revives valid traffic', () => {
        const node = worker('node1', {lastMessage:now - 60001});
        router.checkTimeouts(); expect(node.pingSent).toBe(now);
        receive({command:'PONG'}); expect(node.pingSent).toBeUndefined();
        node.pingSent = now - 60001; router.checkTimeouts(); expect(node.disconnected).toBe(true);
        receive({command:'PONG'}); expect(node.disconnected).toBe(false); expect(node.lastMessage).toBe(now);
    });
    it('does not accidentally treat inherited names as existing nodes', () => {
        expect(router.enableNode('constructor')).toBe(false); expect(router.workers.toString).toBeUndefined();
        receive(hello(), '__proto__'); expect(router.workers['__proto__']?.identity).toBe('__proto__');
    });
});

describe('Typed Socket.IO wrapper', () => {
    let wrapper: Socket, incoming: Record<string, (...args:unknown[]) => void>, emitted: jasmine.Spy, native: SocketIoSocket;
    const secret = 'socket-test-secret';
    beforeEach(() => {
        spyOn(logger, 'info'); incoming = {}; emitted = jasmine.createSpy('emit');
        native = {id:'socket1', request:{user:JSON.parse(JSON.stringify(details()))}, on:(event:string, callback:(...args:unknown[]) => void) => {
            incoming[event] = callback;
        }, emit:emitted,
        join:jasmine.createSpy('join'), leave:jasmine.createSpy('leave'), disconnect:jasmine.createSpy('disconnect')} as unknown as SocketIoSocket;
        wrapper = new Socket(native, {config:{secret}});
    });
    it('dispatches valid client arguments with the authenticated wrapper and suppresses invalid/anonymous calls', () => {
        const callback = jasmine.createSpy('chat'); wrapper.registerEvent('lobbychat', callback);
        incoming.lobbychat('hello'); expect(callback).toHaveBeenCalledWith(wrapper, 'hello');
        incoming.lobbychat({$ne:null}); wrapper.user = undefined; incoming.lobbychat('anonymous'); expect(callback.calls.count()).toBe(1);
    });
    it('prevents unsupported engine commands from reaching dynamic game dispatch', () => {
        const callback = jasmine.createSpy('game'); wrapper.registerEvent('game', callback);
        incoming.game('initialise'); incoming.game('constructor'); incoming.game('menuButton', 'yes', 'select', 'prompt1');
        expect(callback.calls.count()).toBe(1); expect(callback).toHaveBeenCalledWith(wrapper, 'menuButton', 'yes', 'select', 'prompt1');
    });
    it('reports synchronous and asynchronous failures and supports game-node Raven configuration', async () => {
        const reported = spyOn(Raven, 'captureException');
        wrapper = new Socket(native, {config:{secret, sentryDsn:'configured'}});
        const error = new Error('handler error'); wrapper.registerEvent('chat', () => {
            throw error;
        }); incoming.chat('sync');
        wrapper.registerEvent('chat', () => Promise.reject(error)); incoming.chat('async'); await Promise.resolve();
        expect(reported.calls.count()).toBe(2); expect(reported).toHaveBeenCalledWith(error, {extra:['async']});
    });
    it('validates signed authentication claims and preserves the database-lookup event', () => {
        wrapper.user = undefined; const authenticated = jasmine.createSpy('authenticated'); wrapper.on('authenticate', authenticated);
        for(const claims of [{_id:'invalid', username:'Alice', email:'alice@example.com'}, {_id:'507f1f77bcf86cd799439011', username:{$ne:null}, email:'x'}]) {
            incoming.authenticate(jwt.sign(claims, secret));
        }
        incoming.authenticate(42); incoming.authenticate('invalid'); expect(authenticated).not.toHaveBeenCalled();
        incoming.authenticate(jwt.sign(JSON.parse(JSON.stringify(details())), secret)); expect(authenticated.calls.count()).toBe(1);
        expect(wrapper.user).toBeUndefined(); expect(emitted).not.toHaveBeenCalledWith('authfailed');
    });
    it('preserves outbound arguments, channels, disconnect reasons and request-user validation', () => {
        const disconnected = jasmine.createSpy('disconnect'); wrapper.on('disconnect', disconnected);
        wrapper.send('handoff', {address:'localhost', port:'5000', protocol:'http', name:'node1', authToken:'token', gameId:'game1'});
        expect(emitted.calls.mostRecent().args[0]).toBe('handoff'); wrapper.joinChannel('game1'); wrapper.leaveChannel('game1'); wrapper.disconnect();
        incoming.disconnect('transport close'); expect(disconnected).toHaveBeenCalledWith(wrapper, 'transport close');
        Object.assign(native.request, {user:{username:{$ne:null}}}); expect(new Socket(native).user).toBeUndefined();
    });
    it('preserves MongoDB IDs and Dates in database-derived handshake principals', () => {
        const id = new ObjectId(), registered = new Date();
        Object.assign(native.request, {user:{...details(), _id:id, registered, tokens:[{_id:new ObjectId(), token:'signature', exp:new Date()}]}});
        const authenticated = new Socket(native);
        expect(authenticated.user?._id).toBe(id); expect(authenticated.user?.registered).toBe(registered);
        expect(authenticated.user?.tokens?.[0].exp).toEqual(jasmine.any(Date));
    });
});

describe('Loopback ZeroMQ router', () => {
    it('registers a real dealer and returns multipart commands with its exact identity', async () => {
        const transport = new Router({linger:0}); await transport.bind('tcp://127.0.0.1:0');
        const dealer = new Dealer({routingId:'typed-node', linger:0, receiveTimeout:2000}); dealer.connect(transport.lastEndpoint!);
        const frames = await (async () => {
            await dealer.send(JSON.stringify(hello())); return transport.receive();
        })();
        const fakeTransport = {identity:'router', linger:0, closed:false, bind:() => undefined, connect:() => undefined, monitor:() => undefined, close:() => undefined,
            on:() => undefined, send:(message:unknown) => {
                void transport.send(message as string[]);
            }} satisfies ZmqTransport;
        const router = new GameRouter({transport:fakeTransport, gameService:{create:jasmine.createSpy('create'), update:jasmine.createSpy('update')}});
        try {
            router.onMessage(...frames); expect(router.workers['typed-node']?.identity).toBe('typed-node');
            router.sendCommand('typed-node', 'CONNECTFAILED', {gameId:'game1', username:'Alice'});
            const reply = await dealer.receive(); expect(reply[0].length).toBe(0);
            expect(v.parseRouterMessage(reply)).toEqual({command:'CONNECTFAILED', arg:{gameId:'game1', username:'Alice'}});
        } finally {
            router.close(); dealer.close(); transport.close();
        }
    });
});

describe('Loopback Socket.IO event dispatch', () => {
    it('avoids authentication retry loops and accepts a fresh token after rejected attempts', async () => {
        const server = http.createServer(); const io: SocketIoServer = new IoServer(server, {perMessageDeflate:false});
        const secret = 'loopback-auth-test-secret';
        const authenticated = jasmine.createSpy('authenticated'), chat = jasmine.createSpy('chat');
        let wrapper: Socket | undefined, outgoing: jasmine.Spy | undefined;
        io.on('connection', socket => {
            outgoing = spyOn(socket, 'emit').and.callThrough();
            wrapper = new Socket(socket, {config:{secret}});
            wrapper.on('authenticate', (_socket, user) => {
                authenticated(user); wrapper!.user = new User(user);
            });
            wrapper.registerEvent('lobbychat', chat);
        });
        await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
        const origin = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/socket.io/?EIO=4&transport=polling';
        const request = (url:string, method = 'GET', body?:string) => fetch(url, {method, body, signal:AbortSignal.timeout(2500), headers:{'Content-Type':'text/plain'}});
        const user = JSON.parse(JSON.stringify(new User({_id:new ObjectId('507f1f77bcf86cd799439011'), username:'Alice', email:'alice@example.com'}).getWireSafeDetails()));
        try {
            const handshake = await (await request(origin)).text(); const session = JSON.parse(handshake.slice(1)) as {sid:string};
            const url = origin + '&sid=' + session.sid; await request(url, 'POST', '40'); await (await request(url)).text();
            // The existing client handles authfailed by checking HTTP auth and
            // immediately resending its current token, before any HTTP refresh.
            // Echoing authfailed here therefore triggers an unbounded retry loop.
            for(const token of [jwt.sign(user, secret, {expiresIn:-1}), 'invalid', null, jwt.sign({...user, _id:'invalid'}, secret)]) {
                await request(url, 'POST', '42' + JSON.stringify(['authenticate', token]));
            }
            await request(url, 'POST', '42["lobbychat","anonymous"]');
            expect(authenticated).not.toHaveBeenCalled(); expect(chat).not.toHaveBeenCalled();
            expect(wrapper?.user).toBeUndefined(); expect(outgoing).not.toHaveBeenCalledWith('authfailed');
            await request(url, 'POST', '42' + JSON.stringify(['authenticate', jwt.sign(user, secret, {expiresIn:'5m'})]));
            await request(url, 'POST', '42["lobbychat","authenticated"]');
            expect(authenticated.calls.count()).toBe(1); expect(wrapper?.user?.username).toBe('Alice');
            expect(chat.calls.count()).toBe(1); expect(chat.calls.mostRecent().args[1]).toBe('authenticated');
            await request(url, 'POST', '42' + JSON.stringify(['authenticate', jwt.sign(user, secret, {expiresIn:-1})]));
            await request(url, 'POST', '42["lobbychat","still authenticated"]');
            expect(authenticated.calls.count()).toBe(1); expect(chat.calls.count()).toBe(2);
            expect(wrapper?.user?.username).toBe('Alice'); expect(outgoing).not.toHaveBeenCalledWith('authfailed');
        } finally {
            await new Promise<void>(resolve => io.close(() => resolve())); server.closeAllConnections();
        }
    });
    it('accepts existing Engine.IO/Socket.IO packets and blocks invalid payloads', async () => {
        const server = http.createServer(); const io: SocketIoServer = new IoServer(server, {perMessageDeflate:false});
        const handler = jasmine.createSpy('chat'), joined = jasmine.createSpy('join'), command = jasmine.createSpy('command');
        io.on('connection', socket => {
            Object.assign(socket.request, {user:JSON.parse(JSON.stringify(details()))}); const wrapper = new Socket(socket); wrapper.registerEvent('lobbychat', handler); wrapper.registerEvent('joingame', joined); wrapper.registerEvent('game', command);
        });
        await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
        const origin = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/socket.io/?EIO=4&transport=polling';
        const request = (url:string, method = 'GET', body?:string) => fetch(url, {method, body, signal:AbortSignal.timeout(2500), headers:{'Content-Type':'text/plain'}});
        try {
            const handshake = await (await request(origin)).text(); const session = JSON.parse(handshake.slice(1)) as {sid:string};
            const url = origin + '&sid=' + session.sid; await request(url, 'POST', '40'); await (await request(url)).text();
            await request(url, 'POST', '42["lobbychat","hello from client"]');
            await request(url, 'POST', '42["lobbychat",{"$ne":null}]');
            await request(url, 'POST', '42["joingame","game1",null]');
            await request(url, 'POST', '42["game","menuButton","yes",null,"prompt1"]');
            await new Promise<void>(resolve => setImmediate(resolve)); expect(handler.calls.count()).toBe(1);
            expect(handler.calls.mostRecent().args[1]).toBe('hello from client');
            expect(joined.calls.mostRecent().args.slice(1)).toEqual(['game1', null]);
            expect(command.calls.mostRecent().args.slice(1)).toEqual(['menuButton', 'yes', null, 'prompt1']);
        } finally {
            await new Promise<void>(resolve => io.close(() => resolve())); server.closeAllConnections();
        }
    });
});
