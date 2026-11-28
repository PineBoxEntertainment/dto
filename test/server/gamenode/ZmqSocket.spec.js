const { Router } = require('zeromq');
const zmq = require('zeromq/v5-compat');
const ZmqSocket = require('../../../server/gamenode/zmqsocket');

describe('ZmqSocket transport', function() {
    beforeEach(function(done) {
        this.router = new Router({ linger: 0 });
        this.router.bind('tcp://127.0.0.1:0').then(() => {
            const createSocket = zmq.socket;
            spyOn(zmq, 'socket').and.callFake(type => {
                const socket = createSocket(type);
                socket.linger = 0;
                const connect = socket.connect.bind(socket);
                // Use an ephemeral loopback port without changing application config.
                spyOn(socket, 'connect').and.callFake(() => connect(this.router.lastEndpoint));
                return socket;
            });

            this.client = new ZmqSocket('game.example', 'http', 'test-version');
            this.client.on('onGameSync', sync => sync([]));
            return this.router.receive();
        }).then(([identity, message]) => {
            this.identity = identity;
            this.hello = JSON.parse(message.toString());
            done();
        }).catch(done.fail);
    });

    afterEach(function() {
        if(this.client) {
            this.client.socket.close();
        }
        this.router.close();
    });

    it('registers the worker identity and game details after connecting', function() {
        expect(this.identity.toString()).toBe(this.client.socket.identity);
        expect(this.hello.command).toBe('HELLO');
        expect(this.hello.arg.address).toBe('game.example');
        expect(this.hello.arg.protocol).toBe('http');
        expect(this.hello.arg.version).toBe('test-version');
        expect(this.hello.arg.games).toEqual([]);
    });

    it('replies to a multipart PING with PONG', function(done) {
        this.router.send([this.identity, '', JSON.stringify({ command: 'PING' })])
            .then(() => this.router.receive())
            .then(([identity, message]) => {
                expect(identity.toString()).toBe(this.identity.toString());
                expect(JSON.parse(message.toString())).toEqual({ command: 'PONG' });
                done();
            }).catch(done.fail);
    });

    it('dispatches the game payload from a multipart STARTGAME', function(done) {
        const User = require('../../../server/models/User');
        const game = { id: 'test-game', name: 'Test game', createdAt: new Date().toISOString(),
            owner: new User({ username: 'Alice', email: 'alice@example.com' }).getDetails(), players: {}, spectators: {} };
        this.client.once('onStartGame', actual => {
            expect(actual).toEqual(game);
            done();
        });
        this.router.send([this.identity, '', JSON.stringify({ command: 'STARTGAME', arg: game })])
            .catch(done.fail);
    });

    it('dispatches card data without changing the payload', function(done) {
        const cards = { cardData: { '01084': { code: '01084', title: 'Shotgun', type: 'Goods', type_code: 'goods' } }, packData: [], restrictedListData: [] };
        this.client.once('onCardData', actual => {
            expect(actual).toEqual(cards);
            done();
        });
        this.router.send([this.identity, '', JSON.stringify({ command: 'CARDDATA', arg: cards })])
            .catch(done.fail);
    });

    it('ignores malformed commands and framing, then still answers a valid PING', function(done) {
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

    it('registers again with the same identity after the router restarts', function(done) {
        const endpoint = this.router.lastEndpoint;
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
