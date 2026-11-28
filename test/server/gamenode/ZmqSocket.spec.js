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
        const game = { id: 'test-game', players: ['Alice', 'Bob'] };
        this.client.once('onStartGame', actual => {
            expect(actual).toEqual(game);
            done();
        });
        this.router.send([this.identity, '', JSON.stringify({ command: 'STARTGAME', arg: game })])
            .catch(done.fail);
    });

    it('dispatches card data without changing the payload', function(done) {
        const cards = { '01084': { title: 'Shotgun' } };
        this.client.once('onCardData', actual => {
            expect(actual).toEqual(cards);
            done();
        });
        this.router.send([this.identity, '', JSON.stringify({ command: 'CARDDATA', arg: cards })])
            .catch(done.fail);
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
