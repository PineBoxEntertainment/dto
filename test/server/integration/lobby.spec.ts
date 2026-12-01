import http = require('node:http');
import type {IMonkManager} from 'monk';
import type {ZmqTransport} from '../../../server/communication/zmqTransport.js';
import Lobby = require('../../../server/lobby.js');
import GameRouter = require('../../../server/gamerouter.js');
import User = require('../../../server/models/User.js');
import ConfigService = require('../../../server/services/ConfigService.js');
import CardService = require('../../../server/services/CardService.js');
import DeckService = require('../../../server/services/DeckService.js');
import EventService = require('../../../server/services/EventService.js');
import UserService = require('../../../server/services/UserService.js');
import MessageService = require('../../../server/services/MessageService.js');
import {socket} from '../../helpers/socketFixture.js';
import {spyMethods} from '../../helpers/spies.js';
import {defined} from '../../helpers/assertions.js';

function fixture() {
    const configService = new ConfigService();
    spyOn(configService, 'getValue').and.callFake((key: string) => key === 'workerTimeout' ? 1 : 6000);
    // Services obtain collection handles only. All query methods used here are
    // replaced below; this adapter never connects to a database.
    const db = {get: () => ({})} as unknown as IMonkManager;
    const transport = {identity: 'router', linger: 0, closed: false, bind: () => undefined,
        connect: () => undefined, send: () => undefined, monitor: () => undefined,
        close: () => undefined, on: () => undefined} satisfies ZmqTransport;
    const router = new GameRouter({configService, transport, gameService: {
        create: state => Promise.resolve({...state, _id: 'stored'}),
        update: () => Promise.resolve({ok: 1, n: 1, nModified: 1})
    }});
    const cardService = new CardService(db);
    spyOn(cardService, 'getAllCards').and.returnValue(Promise.resolve({}));
    spyOn(cardService, 'getRestrictedList').and.returnValue(Promise.resolve([
        {_id: 'default', name: 'Default RL', banned: [], restricted: []}
    ]));
    const lobby = new Lobby(http.createServer(), {configService, router, cardService,
        deckService: new DeckService(db), eventService: new EventService(db),
        userService: new UserService(db, configService), messageService: new MessageService(db)});
    const account = new User({username: 'test', email: 'test@example.com', settings: {}});
    const client = spyMethods(Object.assign(socket('socket1'), {user: account}), ['joinChannel', 'send']);
    lobby.sockets[client.id] = client;
    return {lobby, router, client};
}

describe('lobby', () => {
    let current: ReturnType<typeof fixture>;
    beforeEach(() => {
        current = fixture();
    });
    afterEach(() => {
        current.lobby.close(); current.router.close();
    });

    describe('onNewGame', () => {
        describe('when called once', () => {
            beforeEach(async () => {
                await current.lobby.onNewGame(current.client, {name: 'Test game', eventId: 'none'});
            });
            it('should create a new game with the player in it', () => {
                const games = Object.values(current.lobby.games);
                expect(games.length).toBe(1);
                expect(defined(games[0].players.test).name).toBe('test');
            });
        });
        describe('when called twice', () => {
            beforeEach(async () => {
                await current.lobby.onNewGame(current.client, {name: 'Test game', eventId: 'none'});
                await current.lobby.onNewGame(current.client, {name: 'Test game', eventId: 'none'});
            });
            it('should only create 1 game', () => {
                expect(Object.values(current.lobby.games).length).toBe(1);
            });
        });
    });
});
