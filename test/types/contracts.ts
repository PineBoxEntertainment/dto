// Compile-only checks. @ts-expect-error must fail if a contract becomes too broad.
import ArrayHelpers = require('../../server/Array.js');
import ConfigService = require('../../server/services/ConfigService.js');
import User = require('../../server/models/User.js');
import type { DatabaseId, UserDetails } from '../../server/types/user.js';
import type { CardData, PhaseName } from '../../server/types/cards.js';
import type { DeckData } from '../../server/types/deck.js';
import type { NodeToRouterMessage, RouterToNodeMessage, Serialized } from '../../server/types/protocol.js';

type Assert<T extends true> = T;
type IsTyped<T> = 0 extends (1 & T) ? false : true;
export type DatabaseIdIsTyped = Assert<IsTyped<DatabaseId>>;
export type UserIdIsTyped = Assert<IsTyped<UserDetails['_id']>>;
export type WireIdsAreStrings = Assert<Serialized<UserDetails>['_id'] extends string | undefined ? true : false>;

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
    user.getWireSafeDetails().password;
    // @ts-expect-error Public details do not expose refresh tokens.
    user.getDetails().tokens;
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
