import {Router} from 'zeromq';
import type {NodeToRouterPayloads, RouterToNodePayloads, StartGameDto} from '../../../server/types/protocol.js';
import {defined} from '../../helpers/assertions.js';
import {serialize} from '../../../server/communication/serialize.js';
import {parseWorkerMessage} from '../../../server/communication/validation.js';
import User = require('../../../server/models/User.js');
interface Fixture {
    router: Router;
    client: ZmqSocket;
    identity: Buffer;
    hello: {command: 'HELLO';
        arg: NodeToRouterPayloads['HELLO']
    }}
import zmq = require('zeromq/v5-compat');
import ZmqSocket = require('../../../server/gamenode/zmqsocket');

describe('ZmqSocket transport', function(this: Fixture) {
    beforeEach(function(this: Fixture, done: DoneFn) {
        this.router = new Router({ linger: 0 });
        this.router.bind('tcp://127.0.0.1:0').then(() => {
            const createSocket = zmq.socket;
            spyOn(zmq, 'socket').and.callFake((type: Parameters<typeof zmq.socket>[0]) => {
                const socket = createSocket(type);
                socket.linger = 0;
                const connect = socket.connect.bind(socket);
                // Use an ephemeral loopback port without changing application config.
                spyOn(socket, 'connect').and.callFake(() => connect(defined(this.router.lastEndpoint)));
                return socket;
            });

            this.client = new ZmqSocket('game.example', 'http', 'test-version');
            this.client.on('onGameSync', sync => sync([]));
            return this.router.receive();
        }).then(([identity, message]) => {
            this.identity = identity;
            const hello = parseWorkerMessage([identity, message]);
            if(hello.command !== 'HELLO') {
                throw new Error('Expected worker registration');
            }
            this.hello = hello;
            done();
        }).catch(done.fail);
    });

    afterEach(function(this: Fixture) {
        if(this.client) {
            this.client.socket.close();
        }
        this.router.close();
    });

    it('registers the worker identity and game details after connecting', function(this: Fixture) {
        expect(this.identity.toString()).toBe(this.client.socket.identity);
        expect(this.hello.command).toBe('HELLO');
        expect(this.hello.arg.address).toBe('game.example');
        expect(this.hello.arg.protocol).toBe('http');
        expect(this.hello.arg.version).toBe('test-version');
        expect(this.hello.arg.games).toEqual([]);
    });

    it('replies to a multipart PING with PONG', function(this: Fixture, done: DoneFn) {
        this.router.send([this.identity, '', JSON.stringify({ command: 'PING' })])
            .then(() => this.router.receive())
            .then(([identity, message]) => {
                expect(identity.toString()).toBe(this.identity.toString());
                expect(JSON.parse(message.toString())).toEqual({ command: 'PONG' });
                done();
            }).catch(done.fail);
    });

    it('dispatches the game payload from a multipart STARTGAME', function(this: Fixture, done: DoneFn) {
        const game: StartGameDto = { id: 'test-game', name: 'Test game', createdAt: new Date().toISOString(),
            owner: serialize(new User({ username: 'Alice', email: 'alice@example.com' }).getDetails()), players: {}, spectators: {} };
        this.client.once('onStartGame', actual => {
            expect(actual).toEqual(game);
            done();
        });
        this.router.send([this.identity, '', JSON.stringify({ command: 'STARTGAME', arg: game })])
            .catch(done.fail);
    });

    it('dispatches card data without changing the payload', function(this: Fixture, done: DoneFn) {
        const cards: RouterToNodePayloads['CARDDATA'] = { cardData: { '01084': { code: '01084', title: 'Shotgun', type: 'Goods', type_code: 'goods' } }, packData: [], restrictedListData: [] };
        this.client.once('onCardData', actual => {
            expect(actual).toEqual(cards);
            done();
        });
        this.router.send([this.identity, '', JSON.stringify({ command: 'CARDDATA', arg: cards })])
            .catch(done.fail);
    });

    it('ignores malformed commands and framing, then still answers a valid PING', function(this: Fixture, done: DoneFn) {
        const started = jasmine.createSpy('onStartGame');
        this.client.on('onStartGame', started);
        this.router.send([this.identity, '', '{invalid'])
            .then(() => this.router.send([this.identity, '', JSON.stringify({ command: 'STARTGAME', arg: { id: 'incomplete' } })]))
            .then(() => this.router.send([this.identity, '', JSON.stringify({ command: 'UNKNOWN' })]))
            .then(() => this.router.send([this.identity, 'bad-delimiter', JSON.stringify({ command: 'PING' })]))
            .then(() => this.router.send([this.identity, '', JSON.stringify({ command: 'PING' })]))
            .then(() => this.router.receive())
            .then(([, message]) => {
                expect(JSON.parse(message.toString())).toEqual({ command: 'PONG' });
                expect(started).not.toHaveBeenCalled();
                done();
            }).catch(done.fail);
    });

    it('registers again with the same identity after the router restarts', function(this: Fixture, done: DoneFn) {
        const endpoint = defined(this.router.lastEndpoint);
        this.router.close();
        this.router = new Router({ linger: 0 });
        this.router.bind(endpoint)
            .then(() => this.router.receive())
            .then(([identity, message]) => {
                expect(identity.toString()).toBe(this.identity.toString());
                expect(JSON.parse(message.toString())).toEqual(this.hello);
                done();
            }).catch(done.fail);
    });
});
