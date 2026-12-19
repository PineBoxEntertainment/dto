import type { IMonkManager } from 'monk';
import type { RefreshToken, UserData, StoredUserData } from '../../../server/types/user.js';
import type { CardData } from '../../../server/types/cards.js';
import type { OfficialRestrictedVersion } from '../../../server/types/services.js';
import UserService = require('../../../server/services/UserService.js');
import ConfigService = require('../../../server/services/ConfigService.js');
import CardService = require('../../../server/services/CardService.js');
import DeckService = require('../../../server/services/DeckService.js');
import MessageService = require('../../../server/services/MessageService.js');
import NewsService = require('../../../server/services/NewsService.js');
import EventService = require('../../../server/services/EventService.js');
import BanlistService = require('../../../server/services/BanlistService.js');
import GameService = require('../../../server/services/GameService.js');
import { parseOfficialVersions } from '../../../server/services/restrictedList.js';
import { ObjectId } from 'mongodb';
import crypto = require('node:crypto');
import { readFileSync } from 'node:fs';
import fsPromises = require('node:fs/promises');
import paths = require('../../../server/paths.js');
import logger = require('../../../server/log.js');

// A service needs only get() from the manager. Collections are deliberately
// minimal test doubles; this assertion does not weaken production DB types.
function database(collections: Record<string, object>): IMonkManager {
    return { get: (name: string) => {
        if(!collections[name]) {
            throw new Error('Unexpected collection: ' + name);
        }
        return collections[name];
    } } as IMonkManager;
}

function userService(users: object) {
    const config = new ConfigService();
    spyOn(config, 'getValue').and.returnValue('test-refresh-secret');
    return new UserService(database({ users, sessions: {} }), config);
}

function tokenFor(username: string, exp: Date | string) {
    const _id = new ObjectId();
    const token = crypto.createHmac('sha512', 'test-refresh-secret')
        .update(`REFRESH ${username} ${_id}`).digest('hex');
    return { _id, token, exp };
}

describe('Typed database services', () => {
    beforeEach(() => {
        spyOn(logger, 'error');
        spyOn(logger, 'info');
    });

    it('looks up literal usernames case-insensitively and returns the User model', async () => {
        const find = jasmine.createSpy('find').and.returnValue(Promise.resolve([
            { username: 'Player.+', email: 'player@example.com' }
        ]));
        const result = await userService({ find }).getUserByUsername('PLAYER.+');
        const query = find.calls.mostRecent().args[0] as { username: { $regex: RegExp } };
        expect(query.username.$regex.test('Player.+')).toBe(true);
        expect(query.username.$regex.test('PlayerAA')).toBe(false);
        expect(result && result.username).toBe('Player.+');
    });

    it('returns undefined when username, email, or ID lookups have no matching user', async () => {
        const service = userService({ find: () => Promise.resolve([]) });
        expect(await service.getUserByUsername('missing')).toBeUndefined();
        expect(await service.getUserByEmail('missing@example.com')).toBeUndefined();
        expect(await service.getUserById(new ObjectId())).toBeUndefined();
    });

    it('normalizes legacy string permission flags on database reads without modifying stored records', async () => {
        const record: StoredUserData = {_id:new ObjectId(), username:'Player', email:'player@example.com',
            permissions:{isAdmin:'true', canManageGames:'false', isSupporter:true, isContributor:false}, enableGravatar:'false'};
        const update = jasmine.createSpy('update');
        const service = userService({find:() => Promise.resolve([record]), update});
        for(const user of [await service.getUserByUsername('Player'), await service.getUserByEmail(record.email), await service.getUserById(record._id!)]) {
            expect(user?.isAdmin).toBe(true); expect(user?.permissions.canManageGames).toBe(false);
            expect(user?.isSupporter).toBe(true); expect(user?.isContributor).toBe(false);
            expect(user?.permissions.canManageNodes).toBeUndefined();
            expect(user?.getWireSafeDetails().permissions.isAdmin).toBe(true);
            expect(user?.enableGravatar).toBe(false);
        }
        expect((await service.getRefreshTokenById('Player', new ObjectId()))?.permissions?.isAdmin).toBe(true);
        expect((await service.getPossiblyLinkedAccounts({username:'Player', tokens:[tokenFor('Player', new Date())]}))?.[0].permissions?.canManageGames).toBe(false);
        expect(record.permissions?.isAdmin).toBe('true'); expect(record.permissions?.canManageGames).toBe('false');
        expect(update).not.toHaveBeenCalled();
    });

    for(const [stored, expected] of [['', false], ['false', false], ['true', true],
        [false, false], [true, true], [null, null], [undefined, undefined]] as const) {
        it(`reads Gravatar preference ${JSON.stringify(stored)} without rewriting the stored record`, async () => {
            const record: StoredUserData = {_id:new ObjectId(), username:'Player', email:'player@example.com', enableGravatar:stored};
            const update = jasmine.createSpy('update');
            const service = userService({find:() => Promise.resolve([record]), update});
            for(const user of [await service.getUserByUsername('Player'), await service.getUserByEmail(record.email), await service.getUserById(record._id!)]) {
                expect(user?.enableGravatar).toBe(expected);
                expect(user?.getWireSafeDetails().enableGravatar).toBe(expected);
                const email = expected ? record.email : 'noreply@doomtown.online';
                const hash = crypto.createHash('md5').update(email).digest('hex');
                expect(user?.getAvatarLink()).toBe(`https://www.gravatar.com/avatar/${hash}?d=identicon`);
            }
            expect((await service.getRefreshTokenById('Player', new ObjectId()))?.enableGravatar).toBe(expected);
            expect((await service.getPossiblyLinkedAccounts({username:'Player', tokens:[tokenFor('Player', new Date())]}))?.[0].enableGravatar).toBe(expected);
            expect(record.enableGravatar).toBe(stored);
            expect(update).not.toHaveBeenCalled();
        });
    }

    it('preserves null fields returned by MongoDB after optional values are cleared', async () => {
        const record: UserData = { username: 'Player', email: 'player@example.com',
            resetToken: null, tokenExpires: null, activationToken: null, activationExpiry: null,
            disabled: null, verified: null, enableGravatar: null };
        const user = await userService({ find: () => Promise.resolve([record]) }).getUserByUsername('Player');
        if(!user) {
            throw new Error('Expected the stored user');
        }
        expect(user.resetToken).toBeNull();
        expect(user.tokenExpires).toBeNull();
        expect(user.activationToken).toBeNull();
        expect(user.disabled).toBeNull();
        expect(user.verified).toBeNull();
        expect(user.enableGravatar).toBeNull();
    });

    it('waits for the user lookup before clearing sessions', async () => {
        let completeLookup!: (users: UserData[]) => void;
        const lookup = new Promise<UserData[]>(resolve => {
            completeLookup = resolve;
        });
        const update = jasmine.createSpy('update').and.returnValue(Promise.resolve({ n: 1 }));
        const service = userService({ find: () => lookup, update });
        const result = service.clearUserSessions('Player');
        expect(update).not.toHaveBeenCalled();
        completeLookup([{ username: 'Player', email: 'player@example.com' }]);
        expect(await result).toBe(true);
        expect(update).toHaveBeenCalledWith({ username: 'Player' }, { $set: { tokens: [] } });
    });

    it('rejects session clearing for a missing user without updating the database', async () => {
        const update = jasmine.createSpy('update');
        const result = await userService({ find: () => Promise.resolve([]), update })
            .clearUserSessions('missing').then(() => 'unexpected success', (error: unknown) => error);
        expect(result).toBe('User not found');
        expect(update).not.toHaveBeenCalled();
    });

    it('rejects a failed session update instead of leaving the request pending', async () => {
        const failure = new Error('database unavailable');
        const result = await userService({
            find: () => Promise.resolve([{ username: 'Player', email: 'player@example.com' }]),
            update: () => Promise.reject(failure)
        }).clearUserSessions('Player').then(() => 'unexpected success', (error: unknown) => error);
        expect(result).toBe(failure);
    });

    it('generates refresh tokens with MongoDB IDs and verifies the existing HMAC format', async () => {
        const update = jasmine.createSpy('update').and.returnValue(Promise.resolve({ n: 1 }));
        const service = userService({ update });
        const result = await service.addRefreshToken('Player', undefined, '127.0.0.1');
        if(!result) {
            throw new Error('Expected a refresh token');
        }
        expect(result.id instanceof ObjectId).toBe(true);
        const write = update.calls.mostRecent().args[1] as { $push: { tokens: RefreshToken } };
        expect(write.$push.tokens.ip).toBe('127.0.0.1');
        expect(write.$push.tokens.token).toBe(result.token);
        expect(service.verifyRefreshToken('Player', write.$push.tokens)).toBe(true);
        expect(service.verifyRefreshToken('SomeoneElse', write.$push.tokens)).toBe(false);
    });

    it('rejects expired and tampered refresh tokens', () => {
        const service = userService({});
        expect(service.verifyRefreshToken('Player', tokenFor('Player', new Date(Date.now() + 60000)))).toBe(true);
        expect(service.verifyRefreshToken('Player', tokenFor('Player', new Date(Date.now() - 60000)))).toBe(false);
        const tampered = tokenFor('Player', new Date(Date.now() + 60000));
        tampered.token = 'invalid';
        expect(service.verifyRefreshToken('Player', tampered)).toBe(false);
    });

    it('preserves undefined results from caught refresh-token database failures', async () => {
        const fail = () => Promise.reject(new Error('database unavailable'));
        const service = userService({ find: fail, update: fail });
        expect(await service.addRefreshToken('Player', undefined, undefined)).toBeUndefined();
        expect(await service.getRefreshTokenById('Player', new ObjectId())).toBeUndefined();
        expect(await service.updateRefreshTokenUsage(new ObjectId(), undefined)).toBeUndefined();
        expect(await service.removeRefreshToken('Player', new ObjectId())).toBeUndefined();
        expect(await service.getPossiblyLinkedAccounts({ username: 'Player', tokens: [tokenFor('Player', new Date())] })).toBeUndefined();
    });

    it('skips linked-account queries for users without tokens and deduplicates their IPs', async () => {
        const find = jasmine.createSpy('find').and.returnValue(Promise.resolve([]));
        const service = userService({ find });
        expect(await service.getPossiblyLinkedAccounts({ username: 'Player' })).toEqual([]);
        expect(find).not.toHaveBeenCalled();
        await service.getPossiblyLinkedAccounts({ username: 'Player', tokens: [
            { ...tokenFor('Player', new Date()), ip: '127.0.0.1' },
            { ...tokenFor('Player', new Date()), ip: '127.0.0.1' },
            tokenFor('Player', new Date())
        ] });
        expect(find).toHaveBeenCalledWith({ 'tokens.ip': { $in: ['127.0.0.1'] } });
    });

    it('preserves card indexing and the last duplicate code wins', async () => {
        const cards: CardData[] = [
            { code: '01001', title: 'Old', type: 'Dude', type_code: 'dude' },
            { code: '01001', title: 'New', type: 'Dude', type_code: 'dude' }
        ];
        const service = new CardService(database({ cards: { find: () => Promise.resolve(cards) }, packs: {}, events: {} }));
        expect(await service.getAllCards()).toEqual({ '01001': cards[1] });
    });

    it('preserves undefined card and pack results after caught database failures', async () => {
        const fail = () => Promise.reject(new Error('database unavailable'));
        const service = new CardService(database({ cards: { find: fail }, packs: { find: fail }, events: {} }));
        expect(await service.getAllCards()).toBeUndefined();
        expect(await service.getAllPacks()).toBeUndefined();
    });

    it('preserves array results from bulk card and pack inserts', async () => {
        const collection = {
            remove: () => Promise.resolve({ deletedCount: 0 }),
            insert: <T extends object>(documents: T[]) => Promise.resolve(documents.map(document => ({ ...document, _id: new ObjectId() })))
        };
        const service = new CardService(database({ cards: collection, packs: collection, events: {} }));
        const result = await service.replaceCards([{ code: '01001', title: 'Card', type: 'Dude', type_code: 'dude' }]);
        expect(result.length).toBe(1);
        expect(result[0]._id instanceof ObjectId).toBe(true);
        expect(await service.replacePacks([])).toEqual([]);
    });

    it('keeps official restricted lists available if custom events cannot be loaded', async () => {
        const service = new CardService(database({ cards: {}, packs: {}, events: { find: () => Promise.reject(new Error('database unavailable')) } }));
        const versions = parseOfficialVersions(JSON.parse(readFileSync(paths.resolve('dtdb-data', 'restricted-list.json'), 'utf8')) as unknown);
        const lists = await service.getRestrictedList();
        expect(lists.length).toBe(new Set(versions.map(version => version.cardSet)).size);
        expect(lists.every(list => list.official)).toBe(true);
        expect(lists[lists.length - 1].cardSet).toBe('original');
    });

    it('appends custom events after official lists without changing their fields', async () => {
        const customEvent = { _id: 'custom', name: 'Tournament', restricted: ['01001'] };
        const service = new CardService(database({ cards: {}, packs: {}, events: { find: () => Promise.resolve([customEvent]) } }));
        const lists = await service.getRestrictedList();
        expect(lists[lists.length - 1]).toBe(customEvent);
    });

    it('selects the latest effective restricted-list version within each card set', () => {
        const version = (cardSet: string, date: string, code: string): OfficialRestrictedVersion => ({
            cardSet, date, code, version: '1', issuer: 'Test', formats: [{ name: 'default', restricted: [] }], bannedCards: []
        });
        const older = version('original', '1900-01-01', 'old');
        const latest = version('original', '2000-01-01', 'latest');
        const future = version('original', '2999-01-01', 'future');
        const other = version('new', '2001-01-01', 'other');
        const service = new CardService(database({ cards: {}, packs: {}, events: {} }));
        expect(service.getActiveVersion([older, latest, future, other], 'original')).toBe(latest);
        expect(service.getActiveVersion([older, latest, future, other], 'new')).toBe(other);
    });

    it('rejects malformed restricted-list JSON shapes and retains compatible extra fields', () => {
        const versions = [{ version: '1', issuer: 'Test', cardSet: 'original', code: 'test', date: '2000-01-01',
            formats: [{ name: 'default', restricted: [] }], bannedCards: [], futureField: true }];
        expect(parseOfficialVersions(versions)).toBe(versions);
        expect(() => parseOfficialVersions({ versions })).toThrowError('Invalid official restricted-list data');
        expect(() => parseOfficialVersions([{ ...versions[0], bannedCards: [42] }])).toThrowError('Invalid official restricted-list data');
        expect(() => parseOfficialVersions([{ ...versions[0], formats: [{ name: 'default', restricted: '01001' }] }])).toThrowError('Invalid official restricted-list data');
        expect(() => parseOfficialVersions([{ ...versions[0], formats: [{ name: 'default', restricted: [], restrictedUpTo: 42 }] }])).toThrowError('Invalid official restricted-list data');
    });

    it('rejects unreadable or malformed restricted-list files without querying custom events', async () => {
        const failure = new Error('file unavailable');
        const readFile = spyOn(fsPromises, 'readFile').and.returnValue(Promise.reject(failure));
        const find = jasmine.createSpy('find');
        const service = new CardService(database({ cards: {}, packs: {}, events: { find } }));
        expect(await service.getRestrictedList().catch((error: unknown) => error)).toBe(failure);
        readFile.and.returnValue(Promise.resolve('{invalid json'));
        const error = await service.getRestrictedList().catch((reason: unknown) => reason);
        expect(error instanceof SyntaxError).toBe(true);
        expect(find).not.toHaveBeenCalled();
    });

    it('emits messageDeleted only after deletion succeeds', async () => {
        let completeDeletion!: () => void;
        const deletion = new Promise<void>(resolve => {
            completeDeletion = resolve;
        });
        const service = new MessageService(database({ messages: { remove: () => deletion } }));
        const listener = jasmine.createSpy('messageDeleted');
        service.on('messageDeleted', listener);
        const result = service.removeMessage('message-id');
        expect(listener).not.toHaveBeenCalled();
        completeDeletion();
        await result;
        expect(listener).toHaveBeenCalledWith('message-id');
    });

    it('does not emit messageDeleted after a failed deletion', async () => {
        const failure = new Error('database unavailable');
        const service = new MessageService(database({ messages: { remove: () => Promise.reject(failure) } }));
        const listener = jasmine.createSpy('messageDeleted');
        service.on('messageDeleted', listener);
        expect(await service.removeMessage('message-id').catch((error: unknown) => error)).toBe(failure);
        expect(listener).not.toHaveBeenCalled();
    });

    it('supports clearing the MOTD and retains the existing upsert result behavior', async () => {
        const cleared = { _id: new ObjectId(), type: 'motd' as const, message: null, user: null, time: null, motdType: null };
        const findOneAndUpdate = jasmine.createSpy('findOneAndUpdate').and.returnValue(Promise.resolve(cleared));
        const service = new MessageService(database({ messages: { findOneAndUpdate } }));
        expect(await service.setMotdMessage({})).toBe(cleared);
        expect(findOneAndUpdate).toHaveBeenCalledWith({ type: 'motd' }, {
            $set: { message: undefined, user: undefined, time: undefined, motdType: undefined }
        }, { upsert: true, returnOriginal: false });
    });

    it('projects deck write fields and preserves a null lookup result', async () => {
        const insert = jasmine.createSpy('insert').and.callFake((document: object) => Promise.resolve(document));
        const service = new DeckService(database({ decks: { insert, findOne: () => Promise.resolve(null) } }));
        const deck = await service.create({ username: 'Player', deckName: 'Deck', outfit: { code: '01001' }, drawCards: [] });
        expect(deck.name).toBe('Deck');
        expect(deck.lastUpdated instanceof Date).toBe(true);
        expect(await service.getById(new ObjectId())).toBeNull();
    });

    it('sorts news by publication date and preserves string limit parsing', async () => {
        const find = jasmine.createSpy('find').and.returnValue(Promise.resolve([]));
        const service = new NewsService(database({ news: { find } }));
        await service.getRecentNewsItems({ limit: '10items' });
        expect(find).toHaveBeenCalledWith({}, { sort: { datePublished: -1 }, limit: 10 });
        await service.getRecentNewsItems({});
        expect(find).toHaveBeenCalledWith({}, { sort: { datePublished: -1 } });
    });

    it('returns undefined for a missing banlist entry and null for a missing event', async () => {
        const banlist = new BanlistService(database({ banlist: { find: () => Promise.resolve([]) } }));
        const events = new EventService(database({ events: { findOne: () => Promise.resolve(null) } }));
        expect(await banlist.getEntryByIp('127.0.0.1')).toBeUndefined();
        expect(await events.getEventById('event-id')).toBeNull();
    });

    it('retains half-open game stats bounds and legacy Date/string comparison behavior', async () => {
        const games = [
            { gameId: 'before', startedAt: '2020-01-01', players: [] },
            { gameId: 'from', startedAt: '2021-01-01', players: [] },
            { gameId: 'inside', startedAt: '2021-06-01', players: [] },
            { gameId: 'to', startedAt: '2022-01-01', players: [] },
            { gameId: 'legacy-date', startedAt: new Date('2021-06-01'), players: [] },
            { gameId: 'no-date', players: [] }
        ];
        const service = new GameService(database({ games: { find: () => Promise.resolve(games) } }));
        expect((await service.getAllGames('2021-01-01', '2022-01-01')).map(game => game.gameId)).toEqual(['from', 'inside']);
    });

    it('preserves service-specific errors for database failures', async () => {
        const failure = () => Promise.reject(new Error('database unavailable'));
        const cases = [
            { promise: userService({ find: failure }).getUserByUsername('Player'), message: 'Error occured fetching users' },
            { promise: new DeckService(database({ decks: { findOne: failure } })).getById('deck-id'), message: 'Unable to fetch deck deck-id' },
            { promise: new EventService(database({ events: { find: failure } })).getEvents(), message: 'Error occured fetching events' },
            { promise: new BanlistService(database({ banlist: { find: failure } })).getBanList(), message: 'Error occured fetching banlist' },
            { promise: new GameService(database({ games: { find: failure } })).getAllGames('2021', '2022'), message: 'Unable to get all games' },
            { promise: new NewsService(database({ news: { insert: failure } })).addNews({ poster: 'Player', text: 'News', datePublished: new Date() }), message: 'Error occured adding news item' },
            { promise: new MessageService(database({ messages: { insert: failure } })).addMessage({ user: { username: 'Player', name: 'Player', role: 'user' }, message: 'Hello', time: new Date() }), message: 'Unable to insert message' }
        ];
        await Promise.all(cases.map(async testCase => {
            const error = await testCase.promise.then(() => undefined, (reason: unknown) => reason);
            expect(error instanceof Error && error.message).toBe(testCase.message);
        }));
    });
});
