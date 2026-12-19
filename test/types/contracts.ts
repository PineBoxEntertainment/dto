// Compile-only checks. @ts-expect-error must fail if a contract becomes too broad.
import ArrayHelpers = require('../../server/Array.js');
import ConfigService = require('../../server/services/ConfigService.js');
import User = require('../../server/models/User.js');
import type { DatabaseId, UserDetails } from '../../server/types/user.js';
import type { CardData, PhaseName } from '../../server/types/cards.js';
import type { DeckData } from '../../server/types/deck.js';
import type { NodeToRouterMessage, RouterToNodeMessage, Serialized } from '../../server/types/protocol.js';
import type UserService = require('../../server/services/UserService.js');
import type DeckService = require('../../server/services/DeckService.js');
import type CardService = require('../../server/services/CardService.js');
import type MessageService = require('../../server/services/MessageService.js');
import type ServiceFactory = require('../../server/services/ServiceFactory.js');
import type { HttpRequest, HttpResponse, AuthenticatedRequest } from '../../server/types/http.js';
import { read, deckBody } from '../../server/api/validation.js';
import { wrapAuthenticated } from '../../server/api/http.js';
import { httpRequest } from '../../server/util.js';
import type Socket = require('../../server/socket.js');
import type GameRouter = require('../../server/gamerouter.js');
import type ZmqSocket = require('../../server/gamenode/zmqsocket.js');
import type { SocketIoSocket } from '../../server/types/socket.js';

type Assert<T extends true> = T;
type IsTyped<T> = 0 extends (1 & T) ? false : true;
export type DatabaseIdIsTyped = Assert<IsTyped<DatabaseId>>;
export type UserIdIsTyped = Assert<IsTyped<UserDetails['_id']>>;
export type WireIdsAreStrings = Assert<Serialized<UserDetails>['_id'] extends string | undefined ? true : false>;
export type UserLookupIsTyped = Assert<IsTyped<Awaited<ReturnType<UserService['getUserByUsername']>>>>;
export type UserLookupMayBeMissing = Assert<undefined extends Awaited<ReturnType<UserService['getUserByUsername']>> ? true : false>;
export type TokenLookupMayBeMissing = Assert<undefined extends Awaited<ReturnType<UserService['getRefreshTokenById']>> ? true : false>;
export type DeckLookupMayBeNull = Assert<null extends Awaited<ReturnType<DeckService['getById']>> ? true : false>;
export type BulkInsertReturnsArray = Assert<Awaited<ReturnType<CardService['replaceCards']>> extends CardData[] ? true : false>;
export type BulkInsertIdIsTyped = Assert<IsTyped<Awaited<ReturnType<CardService['replaceCards']>>[number]['_id']>>;
export type CardReadMayFail = Assert<undefined extends Awaited<ReturnType<CardService['getAllCards']>> ? true : false>;
export type FactoryUserServiceIsTyped = Assert<IsTyped<ReturnType<typeof ServiceFactory.userService>>>;
export type HttpBodiesAreUnknown = Assert<unknown extends HttpRequest['body'] ? IsTyped<HttpRequest['body']> : false>;
export type AuthenticatedUserIsTyped = Assert<IsTyped<AuthenticatedRequest['user']>>;
export type WorkerIdentityIsTyped = Assert<IsTyped<ZmqSocket['socket']['identity']>>;
export type SocketIoUserEventsAreTyped = Assert<IsTyped<Parameters<SocketIoSocket['emit']>[0]>>;

export function verifyTransportContracts(socket: Socket, router: GameRouter, worker: ZmqSocket): void {
    socket.registerEvent('selectdeck', (authenticated, gameId, deckId, forSolo) => {
        const name: string = authenticated.user.username;
        const solo: boolean | null | undefined = forSolo;
        void [name, gameId, deckId, solo];
    });
    socket.send('passworderror', 'Wrong password');
    router.sendCommand('node1', 'CLOSEGAME', { gameId: 'game1' });
    worker.send('GAMECLOSED', { game: 'game1' });
    worker.send('PONG');
    // @ts-expect-error Unknown client events cannot be registered.
    socket.registerEvent('unknown', () => undefined);
    // @ts-expect-error Outgoing client events keep their argument types.
    socket.send('passworderror', 42);
    // @ts-expect-error Missing outbound event arguments are rejected.
    socket.send('nodestatus');
    // @ts-expect-error Node commands and their payloads must correspond.
    router.sendCommand('node1', 'CLOSEGAME', { username: 'Alice' });
    // @ts-expect-error Payload-free heartbeats cannot take arbitrary payloads.
    router.sendCommand('node1', 'PING', {});
    // @ts-expect-error Commands cannot be sent in the opposite direction.
    worker.send('STARTGAME', {});
    // @ts-expect-error Worker IDs cannot be numeric or untyped.
    worker.socket.identity = 42;
    // @ts-expect-error Worker events preserve command-specific payload types.
    worker.emit('onStartGame', { id: 'incomplete' });
    // @ts-expect-error Raw Socket.IO emit calls use the application event map.
    socket.socket.emit('misspelled', 'value');
    // @ts-expect-error Game commands cannot invoke arbitrary engine methods.
    socket.socket.emit('game', 'initialise');
    // @ts-expect-error Game event tuples preserve per-command argument types.
    socket.socket.emit('game', 'cardClicked', 42);
}

export function verifyHttpContracts(req: HttpRequest, res: HttpResponse): void {
    // @ts-expect-error Incoming bodies must be validated before accessing fields.
    void req.body.username;
    // @ts-expect-error Authentication must be checked before using the principal.
    void req.user.username;
    // @ts-expect-error Known responses do not allow misspelled fields.
    res.send({ succes: true });
    // @ts-expect-error Token responses contain strings.
    res.send({ token: 42 });
    const deck = read(deckBody, req.body).deck;
    const cardCode: string = deck.outfit.code;
    // @ts-expect-error Validated deck card counts are numeric.
    deck.drawCards[0].count = '2';
    wrapAuthenticated(async (authenticated, response) => {
        const name: string = authenticated.user.username;
        // @ts-expect-error Authenticated principals exclude passwords.
        void authenticated.user.password;
        response.send({ success: true, username: name });
    });
    const binary: Promise<Buffer> = httpRequest('https://example.com/avatar', { encoding: null });
    const text: Promise<string> = httpRequest('https://example.com/text');
    // @ts-expect-error Binary downloads cannot be consumed as text.
    const incorrect: Promise<string> = httpRequest('https://example.com/avatar', { encoding: null });
    void [cardCode, binary, text, incorrect];
}

export function verifyServiceContracts(users: UserService, decks: DeckService, cards: CardService, messages: MessageService): void {
    // @ts-expect-error Numeric identifiers are not MongoDB IDs.
    users.getUserById(42);
    // @ts-expect-error Standalone deck identifiers are strings.
    decks.getByStandaloneId(42);
    // @ts-expect-error Updates require a deck ID.
    decks.update({ username: 'Player', deckName: 'Deck', outfit: { code: '01001' }, drawCards: [] });
    // @ts-expect-error Refresh token signatures are strings.
    users.verifyRefreshToken('Player', { _id: 'id', token: 42, exp: new Date() });
    // @ts-expect-error Bulk inserts require valid card data.
    cards.replaceCards([{ code: '01001', title: 'Card' }]);
    // @ts-expect-error Service events accept only their defined payloads.
    messages.emit('messageDeleted', 42);
    // @ts-expect-error Unknown service event names must not be accepted.
    users.on('unknownEvent', () => undefined);
}

export function verifyContracts(): void {
    const numbers: number[] = ArrayHelpers.flatten([1, [2, [3]]]);
    const names: string[] = ArrayHelpers.flatMap([{ name: 'Player' }], item => [item.name]);
    const groups: [number[], number[]] = ArrayHelpers.partition(numbers, value => value > 1);
    const user = new User({ username: names[0], email: 'player@example.com' });
    const config = new ConfigService();
    const port: number | string | undefined = config.getValue('mqPort');
    const card: CardData = { code: '01001', title: 'Card', type: 'Dude', type_code: 'dude', cost: null, gang_code: ['lawdogs', 'outlaws'] };
    const deck: DeckData = { name: 'Deck', outfit: { code: '01002' }, drawCards: [{ card, count: 2, starting: 1 }] };
    const ping: RouterToNodeMessage = { command: 'PING' };
    const closed: NodeToRouterMessage = { command: 'GAMECLOSED', arg: { game: 'game-id' } };
    const hello: NodeToRouterMessage = { command: 'HELLO', arg: {
        address: 'localhost', port: 5000, protocol: 'http', version: '1.1.8',
        games: [{ id: 'game-id', name: 'Game', owner: 'Player', createdAt: '2026-10-10', players: {}, spectators: [], event: { _id: 'none' } }]
    } };

    // @ts-expect-error Database IDs cannot silently become any.
    const invalidId: DatabaseId = 42;
    // @ts-expect-error Unknown configuration keys must be rejected.
    config.getValue('misspelledKey');
    // @ts-expect-error Missing config values remain possible.
    const requiredSecret: string = config.getValue('secret');
    // @ts-expect-error Wire details do not expose passwords.
    void user.getWireSafeDetails().password;
    // @ts-expect-error Public details do not expose refresh tokens.
    void user.getDetails().tokens;
    // @ts-expect-error Card numeric properties reject unparsed strings.
    card.cost = '2';
    // @ts-expect-error Phase names are derived from the runtime constants.
    const invalidPhase: PhaseName = 'HighNoon';
    // @ts-expect-error The GAMECLOSED payload differs from GAMEWIN.
    const invalidClose: NodeToRouterMessage = { command: 'GAMECLOSED', arg: { game: { gameId: 'id', players: [] } } };
    // @ts-expect-error Socket commands cannot be arbitrary strings.
    const invalidCommand: RouterToNodeMessage = { command: 'UNKNOWN' };
    // @ts-expect-error Serialized user dates are strings, not Date instances.
    const invalidDate: Serialized<UserDetails>['registered'] = new Date();
    // @ts-expect-error Wire schemas do not accept mutable model instances.
    const invalidUser: Serialized<UserDetails> = user;
    // @ts-expect-error A JSON card index is an object, not an engine Map.
    const invalidIndex: import('../../server/types/protocol.js').RouterToNodePayloads['CARDDATA']['cardData'] = new Map();

    void [groups, port, deck, ping, closed, hello, invalidId, requiredSecret, invalidPhase, invalidClose, invalidCommand, invalidDate, invalidUser, invalidIndex];
}
