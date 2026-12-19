import type { IMonkManager } from 'monk';
import type { UserData, StoredUserData, RefreshToken, DatabaseId } from '../../../server/types/user.js';
import type { DeckData } from '../../../server/types/deck.js';
import type { HttpRequest, HttpResponse } from '../../../server/types/http.js';
import Server = require('../../../server/server.js');
import PendingGame = require('../../../server/pendinggame.js');
import UserService = require('../../../server/services/UserService.js');
import MessageService = require('../../../server/services/MessageService.js');
import EventService = require('../../../server/services/EventService.js');
import BanlistService = require('../../../server/services/BanlistService.js');
import Factory = require('../../../server/services/ServiceFactory.js');
import logger = require('../../../server/log.js');
import jwt = require('jsonwebtoken');
import bcrypt = require('bcrypt');
import moment = require('moment');
import crypto = require('node:crypto');
import fs = require('node:fs');
import * as util from '../../../server/util.js';
import * as validation from '../../../server/api/validation.js';
import { userData, parseRouterMessage } from '../../../server/communication/validation.js';
import { isExpiredAccountToken } from '../../../server/api/account.js';
import { ObjectId } from 'mongodb';
import type { AddressInfo } from 'node:net';

const secret = 'http-test-jwt-secret';
const hmacSecret = 'http-test-hmac-secret';
const id = '507f1f77bcf86cd799439011';
const deckId = '507f1f77bcf86cd799439012';
const password = 'test-password';

describe('Compiled HTTP API', () => {
    let server: Server;
    let origin: string;
    let records: StoredUserData[];
    let userService: UserService;
    let deck: DeckData;
    let deckUpdate: jasmine.Spy;
    let deckInsert: jasmine.Spy;
    let newsInsert: jasmine.Spy;
    let findUsers: jasmine.Spy;

    function token(payload: object = { _id: id }) {
        return jwt.sign(payload, secret, { expiresIn: '5m' });
    }
    async function call(url: string, method = 'GET', body?: unknown, auth?: string, raw = false) {
        const response = await fetch(origin + url, { method, signal: AbortSignal.timeout(3000),
            headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...(auth ? { Authorization: 'Bearer ' + auth } : {}) },
            ...(body === undefined ? {} : { body: raw ? String(body) : JSON.stringify(body) }) });
        const result: unknown = await response.json().catch(() => undefined);
        return { status: response.status, body: validation.isRecord(result) ? result : {} };
    }

    beforeEach(async () => {
        spyOn(logger, 'error'); spyOn(logger, 'info'); spyOn(logger, 'warn');
        const config = Factory.configService();
        spyOn(config, 'getValue').and.callFake((key: string) => ({ secret, hmacSecret, requireActivation: false } as Record<string, unknown>)[key]);
        records = [{ _id: new ObjectId(id), username: 'Player', email: 'player@example.com', password: await bcrypt.hash(password, 4), verified: true, tokens: [] }];
        findUsers = jasmine.createSpy('find').and.callFake((query: Record<string, unknown>) => {
            const username = query.username;
            const result = records.filter(record => {
                if(query._id !== undefined && record._id?.toString() !== String(query._id)) {
                    return false;
                }
                if(typeof username === 'string' && record.username !== username) {
                    return false;
                }
                if(validation.isRecord(username) && username.$regex instanceof RegExp && !username.$regex.test(record.username)) {
                    return false;
                }
                if(validation.isRecord(query.email) && query.email.$regex instanceof RegExp && !query.email.$regex.test(record.email)) {
                    return false;
                }
                return true;
            });
            return Promise.resolve(result);
        });
        const users = {
            find: findUsers,
            insert: (record: UserData) => {
                record._id = new ObjectId(); records.push(record); return Promise.resolve(record);
            },
            update: (query: { username?: string; tokens?: { $elemMatch: { _id: DatabaseId } } }, write: { $set?: Record<string, unknown>; $push?: { tokens: RefreshToken }; $pull?: { tokens: { _id: DatabaseId } } }) => {
                const record = records.find(record => query.username ? record.username === query.username : record.tokens?.some(t => t._id.toString() === query.tokens?.$elemMatch._id.toString()));
                if(record) {
                    if(write.$push) {
                        (record.tokens ||= []).push(write.$push.tokens);
                    }
                    if(write.$pull) {
                        record.tokens = record.tokens?.filter(t => t._id.toString() !== write.$pull?.tokens._id.toString());
                    }
                    if(write.$set && query.tokens) {
                        const refresh = record.tokens?.find(t => t._id.toString() === query.tokens?.$elemMatch._id.toString());
                        if(refresh) {
                            refresh.ip = write.$set['tokens.$.ip'] as string; refresh.lastUsed = write.$set['tokens.$.lastUsed'] as Date;
                        }
                    } else if(write.$set) {
                        Object.assign(record, write.$set);
                    }
                }
                return Promise.resolve({ ok: 1, n: 1, nModified: 1 });
            }
        };
        deck = { _id: new ObjectId(deckId), username: 'Player', name: 'Deck', outfit: { code: '01001' }, drawCards: [] };
        deckUpdate = jasmine.createSpy('update').and.callFake((_query: object, write: { $set: Partial<DeckData> }) => {
            Object.assign(deck, write.$set); return Promise.resolve({ ok: 1, n: 1 });
        });
        deckInsert = jasmine.createSpy('insert').and.callFake((document: DeckData) => Promise.resolve({ ...document, _id: new ObjectId() }));
        newsInsert = jasmine.createSpy('insert').and.callFake((document: object) => Promise.resolve({ ...document, _id: new ObjectId() }));
        const collections: Record<string, object> = {
            users, sessions: {},
            decks: { find: () => Promise.resolve([deck]), findOne: () => Promise.resolve(deck), insert: deckInsert, update: deckUpdate, remove: () => Promise.resolve({}) },
            cards: { find: () => Promise.resolve([]) }, packs: { find: () => Promise.resolve([]) },
            events: { find: () => Promise.resolve([]), findOne: () => Promise.resolve(null), insert: (document: object) => Promise.resolve(document), update: () => Promise.resolve({}), remove: () => Promise.resolve({}) },
            news: { find: () => Promise.resolve([]), insert: newsInsert, update: () => Promise.resolve({}), remove: () => Promise.resolve({}) },
            banlist: { find: () => Promise.resolve([]), insert: (document: object) => Promise.resolve(document) },
            messages: { remove: () => Promise.resolve({}) }
        };
        // Collections are minimal fixtures, not an alternate production DB API.
        const db = { get: (name: string) => collections[name] } as IMonkManager;
        userService = new UserService(db, config);
        spyOn(Factory, 'userService').and.returnValue(userService);
        spyOn(Factory, 'messageService').and.returnValue(new MessageService(db));
        spyOn(Factory, 'eventService').and.returnValue(new EventService(db));
        spyOn(Factory, 'banlistService').and.returnValue(new BanlistService(db));
        spyOn(util, 'httpRequest').and.returnValue(Promise.resolve(Buffer.from('avatar')));
        spyOn(fs, 'writeFile').and.callFake((_path: string, _data: Buffer, _encoding: string, callback: (err: null) => void) => callback(null));
        server = new Server(true, db);
        server.init({ db });
        await new Promise<void>(resolve => server.server.listen(0, '127.0.0.1', resolve));
        origin = 'http://127.0.0.1:' + (server.server.address() as AddressInfo).port;
    });

    afterEach(async () => {
        if(server) {
            await new Promise<void>(resolve => {
                server.server.close(() => resolve()); server.server.closeAllConnections();
            });
        }
    });

    it('preserves the login response and omits private fields', async () => {
        const result = await call('/api/account/login', 'POST', { username: 'Player', password });
        expect(result.status).toBe(200); expect(result.body.success).toBe(true);
        expect(result.body.token).toEqual(jasmine.any(String));
        expect(result.body.user).toEqual(jasmine.objectContaining({ username: 'Player', _id: id }));
        const user = validation.read(validation.isRecord, result.body.user);
        expect(user.password).toBeUndefined(); expect(user.tokens).toBeUndefined();
    });

    it('allows legacy accounts to authenticate and start a game with a selected deck', async () => {
        records[0].permissions = {isAdmin:'true', canManageGames:'false', canManageNodes:true};
        const login = await call('/api/account/login', 'POST', {username:'Player', password});
        expect(login.body.success).toBe(true);
        expect(userData(jwt.verify(validation.read(validation.string, login.body.token), secret))).toBe(true);
        const checked = await call('/api/account/checkauth', 'POST', {}, validation.read(validation.string, login.body.token));
        expect(checked.body.success).toBe(true);
        const refreshed = await call('/api/account/token', 'POST', {token:login.body.refreshToken});
        expect(userData(jwt.verify(validation.read(validation.string, refreshed.body.token), secret))).toBe(true);
        const user = await userService.getUserByUsername('Player');
        if(!user) {
            throw new Error('Expected the logged-in user');
        }
        const pending = new PendingGame(user, {name:'Selected deck regression', gameType:'casual'});
        pending.newGame('socket1', user);
        pending.selectDeck(user.username, {...deck, outfit:{code:'01001', title:'Law Dogs', type:'Outfit', type_code:'outfit'}});
        const packet = [Buffer.alloc(0), Buffer.from(JSON.stringify({command:'STARTGAME', arg:pending.getStartGameDetails()}))];
        const message = parseRouterMessage(packet);
        expect(message.command).toBe('STARTGAME');
        if(message.command !== 'STARTGAME') {
            return;
        }
        expect(message.arg.owner.permissions.isAdmin).toBe(true);
        expect(message.arg.players.Player?.user.permissions.canManageGames).toBe(false);
        expect(message.arg.players.Player?.deck?.selected).toBe(true);
        expect(records[0].permissions.isAdmin).toBe('true');
    });

    it('returns boolean Gravatar preferences for legacy accounts during login, authentication, and token refresh', async () => {
        for(const [stored, expected] of [['', false], ['false', false], ['true', true]] as const) {
            records[0].enableGravatar = stored;
            const login = await call('/api/account/login', 'POST', {username:'Player', password});
            expect(login.body.success).toBe(true);
            const auth = validation.read(validation.string, login.body.token);
            const checked = await call('/api/account/checkauth', 'POST', {}, auth);
            const refreshed = await call('/api/account/token', 'POST', {token:login.body.refreshToken});
            for(const result of [login, checked, refreshed]) {
                expect(result.status).toBe(200);
                expect(result.body.success).toBe(true);
                expect(validation.read(validation.isRecord, result.body.user).enableGravatar).toBe(expected);
            }
            for(const value of [auth, refreshed.body.token]) {
                const claims = jwt.verify(validation.read(validation.string, value), secret);
                expect(userData(claims)).toBe(true);
                expect(validation.read(validation.isRecord, claims).enableGravatar).toBe(expected);
            }
            expect(records[0].enableGravatar).toBe(stored);
        }
    });

    it('preserves missing-login-field messages without falling through to a second response', async () => {
        expect((await call('/api/account/login', 'POST', {})).body.message).toBe('Username must be specified');
        expect((await call('/api/account/login', 'POST', { username: 'Player' })).body.message).toBe('Password must be specified');
        expect(logger.error).not.toHaveBeenCalled();
    });

    it('rejects malformed bodies and MongoDB query injection before a user lookup', async () => {
        for(const body of [null, [], { username: { $ne: null }, password }, { username: 'Player', password: 42 }]) {
            expect((await call('/api/account/login', 'POST', body)).status).toBe(400);
        }
        expect(findUsers).not.toHaveBeenCalled();
    });

    it('returns a JSON 400 for malformed JSON syntax', async () => {
        const result = await call('/api/account/login', 'POST', '{invalid', undefined, true);
        expect(result.status).toBe(400); expect(result.body.message).toBe('Invalid JSON');
    });

    it('rejects missing, malformed, expired, and structurally invalid bearer tokens', async () => {
        for(const auth of [undefined, 'bad-token', jwt.sign({ _id: id }, secret, { expiresIn: -1 }), token({ _id: { $ne: null } }), token({ _id: 'invalid' }), token({ username: 'Player' })]) {
            expect((await call('/api/decks', 'GET', undefined, auth)).status).toBe(401);
        }
        expect(findUsers).not.toHaveBeenCalled();
    });

    it('uses current database permissions rather than claims in a signed token', async () => {
        const auth = token({ _id: id, username: 'Admin', permissions: { canEditNews: true } });
        expect((await call('/api/news', 'POST', { text: 'Unauthorized' }, auth)).status).toBe(403);
        expect(newsInsert).not.toHaveBeenCalled();
    });

    it('denies disabled and unverified users at authentication', async () => {
        records[0].disabled = true;
        expect((await call('/api/decks', 'GET', undefined, token())).status).toBe(401);
        records[0].disabled = false; records[0].verified = false;
        expect((await call('/api/decks', 'GET', undefined, token())).status).toBe(401);
    });

    it('finishes every permission-denied response', async () => {
        for(const [url, method] of [['/api/banlist', 'GET'], ['/api/banlist', 'POST'], ['/api/messages/id', 'DELETE'], ['/api/user/Player', 'GET'], ['/api/user/Player', 'PUT'], ['/api/events', 'POST']]) {
            expect((await call(url, method, method === 'GET' || method === 'DELETE' ? undefined : {}, token())).status).toBe(403);
        }
    });

    it('awaits deck saves and uses the authenticated owner and URL ID', async () => {
        const body = { deck: { id: 'injected-id', username: 'SomeoneElse', deckName: 'Updated', outfit: { code: '01001' }, drawCards: [{ card: { code: '01002' }, count: 2, starting: 1 }] } };
        expect((await call('/api/decks/' + deckId, 'PUT', body, token())).body.success).toBe(true);
        expect(deckUpdate).toHaveBeenCalledWith({ _id: deckId }, { $set: jasmine.objectContaining({ name: 'Updated', username: 'Player' }) });
        expect(deck.name).toBe('Updated');
        deckUpdate.and.callFake(() => Promise.reject(new Error('database failure')));
        expect((await call('/api/decks/' + deckId, 'PUT', body, token())).status).toBe(500);
    });

    it('denies access to another owner’s deck', async () => {
        deck.username = 'Other';
        for(const method of ['GET', 'PUT', 'DELETE']) {
            expect((await call('/api/decks/' + deckId, method, undefined, token())).status).toBe(401);
        }
        expect(deckUpdate).not.toHaveBeenCalled();
    });

    it('accepts the client’s short-card and full custom-card deck formats', async () => {
        const custom = { code: 'custom1', title: 'Custom', type: 'Dude', type_code: 'dude', custom: true, cost: null, gang_code: ['lawdogs', 'outlaws'] };
        const result = await call('/api/decks', 'POST', { deck: { deckName: 'Client Deck', outfit: { code: '01001', title: 'Outfit', gang_code: 'lawdogs', pack_code: 'core' }, legend: { code: '01003' }, drawCards: [{ card: custom, count: 1 }] } }, token());
        expect(result.body.success).toBe(true); expect(deckInsert).toHaveBeenCalled();
    });

    it('rejects malformed nested decks without writing them', async () => {
        const base = { deckName: 'Deck', outfit: { code: '01001' }, drawCards: [] };
        for(const deck of [{ ...base, outfit: '01001' }, { ...base, drawCards: [{ card: { code: '01002' }, count: '2' }] }, { ...base, legend: { code: 42 } }]) {
            expect((await call('/api/decks', 'POST', { deck }, token())).status).toBe(400);
        }
        expect(deckInsert).not.toHaveBeenCalled();
    });

    it('refreshes login tokens and records usage with the stored MongoDB token ID', async () => {
        const login = await call('/api/account/login', 'POST', { username: 'Player', password });
        expect(userData(jwt.verify(validation.read(validation.string, login.body.token), secret))).toBe(true);
        const result = await call('/api/account/token', 'POST', { token: login.body.refreshToken });
        expect(result.body.success).toBe(true);
        expect(userData(jwt.verify(validation.read(validation.string, result.body.token), secret))).toBe(true);
        expect(records[0].tokens?.[0].ip).toBe('127.0.0.1');
        const usage = spyOn(userService, 'updateRefreshTokenUsage').and.returnValue(Promise.resolve({ ok: 1, n: 1, nModified: 1 }));
        await call('/api/account/token', 'POST', { token: login.body.refreshToken });
        expect(usage).toHaveBeenCalledWith(records[0].tokens![0]._id, '127.0.0.1');
    });

    it('rejects expired refresh tokens and handles missing stored token arrays', async () => {
        const login = await call('/api/account/login', 'POST', { username: 'Player', password });
        records[0].tokens![0].exp = new Date(0);
        expect((await call('/api/account/token', 'POST', { token: login.body.refreshToken })).body.message).toBe('Invalid refresh token');
        records[0].tokens = undefined;
        expect((await call('/api/account/token', 'POST', { token: login.body.refreshToken })).body.message).toBe('Invalid refresh token');
    });

    it('returns session metadata without token signatures and supports logout', async () => {
        const login = await call('/api/account/login', 'POST', { username: 'Player', password });
        const auth = String(login.body.token);
        const sessions = await call('/api/account/Player/sessions', 'GET', undefined, auth);
        expect(sessions.body.tokens).toEqual([jasmine.objectContaining({ id: records[0].tokens![0]._id.toString(), ip: '127.0.0.1' })]);
        expect(JSON.stringify(sessions.body)).not.toContain(records[0].tokens![0].token);
        const refresh = validation.read(validation.isRecord, login.body.refreshToken);
        expect((await call('/api/account/logout', 'POST', { tokenId: refresh.id }, auth)).body.success).toBe(true);
        expect(records[0].tokens).toEqual([]);
    });

    it('preserves block-list normalization, duplicate detection, removal, and ownership checks', async () => {
        const auth = token();
        expect((await call('/api/account/Player/blocklist', 'POST', { username: 'OTHER' }, auth)).body.success).toBe(true);
        expect((await call('/api/account/Player/blocklist', 'POST', { username: 'other' }, auth)).body.message).toBe('Entry already on block list');
        expect((await call('/api/account/Player/blocklist', 'GET', undefined, auth)).body.blockList).toEqual(['other']);
        expect((await call('/api/account/Player/blocklist/OTHER', 'DELETE', undefined, auth)).body.success).toBe(true);
        expect((await call('/api/account/SomeoneElse/blocklist', 'GET', undefined, auth)).status).toBe(403);
    });

    it('saves profile settings and returns a renewed token for the verified account', async () => {
        const result = await call('/api/account/Player', 'PUT', { data: { email: 'updated@example.com', password: '', enableGravatar: false, settings: { windowTimer: 0, showBgTexture: false, timerSettings: { actions: false } } } }, token());
        expect(result.body.success).toBe(true); expect(result.body.token).toEqual(jasmine.any(String));
        expect(records[0].settings?.windowTimer).toBe(0);
        expect(records[0].enableGravatar).toBe(false);
        expect(validation.read(validation.isRecord, result.body.user).enableGravatar).toBe(false);
        expect((await call('/api/account/checkauth', 'POST', {}, String(result.body.token))).body.success).toBe(true);
    });

    it('rejects string Gravatar preferences on registration and profile updates without storing them', async () => {
        for(const enableGravatar of ['', 'false', 'true']) {
            expect((await call('/api/account/register', 'POST', {username:'NewPlayer', email:'new@example.com', password, enableGravatar})).status).toBe(400);
            expect((await call('/api/account/Player', 'PUT', {data:{email:'player@example.com', enableGravatar}}, token())).status).toBe(400);
        }
        expect(records.length).toBe(1);
        expect(records[0].enableGravatar).toBeUndefined();
    });

    it('rejects malformed nested profile and permission fields', async () => {
        expect((await call('/api/account/Player', 'PUT', { data: { email: 'test@example.com', settings: { timerSettings: { actions: 'true' } } } }, token())).status).toBe(400);
        records[0].permissions = { canManageUsers: true, canManagePermissions: true };
        expect((await call('/api/user/Player', 'PUT', { userToChange: { permissions: { isAdmin: 'true' } } }, token())).status).toBe(400);
    });

    it('returns 404 for a missing admin target and retains permission enforcement', async () => {
        records[0].permissions = { canManageUsers: true };
        expect((await call('/api/user/Missing', 'PUT', { userToChange: {} }, token())).status).toBe(404);
        expect((await call('/api/user/Player', 'PUT', { userToChange: { permissions: { isAdmin: true }, verified: true } }, token())).body.success).toBe(true);
        expect(records[0].permissions?.isAdmin).toBeUndefined();
    });

    it('permits authorized news writes and rejects nested query limits', async () => {
        records[0].permissions = { canEditNews: true };
        expect((await call('/api/news', 'POST', { text: 'News' }, token())).body.newsItem).toEqual(jasmine.objectContaining({ text: 'News', poster: 'Player' }));
        expect((await call('/api/news?limit[x]=1')).status).toBe(400);
    });

    it('keeps public data endpoints available without authentication', async () => {
        for(const url of ['/api/cards', '/api/packs', '/api/restricted-list', '/api/standalone-decks', '/api/events', '/api/news']) {
            const result = await call(url); expect(result.status).toBe(200); expect(result.body.success).toBe(true);
        }
    });

    it('rejects expired activation/reset tokens and accepts current activation data', async () => {
        const expiration = moment().subtract(1, 'day').format('YYYYMMDD-HH:mm:ss');
        records[0].activationToken = 'stored'; records[0].activationTokenExpiry = expiration;
        records[0].resetToken = 'stored'; records[0].tokenExpires = expiration;
        expect((await call('/api/account/activate', 'POST', { id, token: 'stored' })).body.message).toBe('The activation token you have provided has expired.');
        expect((await call('/api/account/password-reset-finish', 'POST', { id, token: 'stored', newPassword: password })).body.message).toBe('The reset token you have provided has expired.');
        records[0].activationTokenExpiry = moment().add(1, 'day').format('YYYYMMDD-HH:mm:ss');
        const signature = crypto.createHmac('sha512', hmacSecret).update('ACTIVATE Player ' + records[0].activationTokenExpiry).digest('hex');
        expect((await call('/api/account/activate', 'POST', { id, token: signature })).body.success).toBe(true);
    });

    it('rejects missing/invalid account-token expiration values', () => {
        expect(isExpiredAccountToken(undefined)).toBe(true); expect(isExpiredAccountToken(null)).toBe(true);
        expect(isExpiredAccountToken('not-a-date')).toBe(true);
        expect(isExpiredAccountToken(moment().add(1, 'day').format('YYYYMMDD-HH:mm:ss'))).toBe(false);
    });

    it('registers using the existing client fields and downloads a derived avatar URL', async () => {
        const result = await call('/api/account/register', 'POST', { username: 'NewPlayer', email: 'new@example.com', password, enableGravatar: true });
        expect(result.body.success).toBe(true); expect(records.some(record => record.username === 'NewPlayer')).toBe(true);
        expect(records.find(record => record.username === 'NewPlayer')?.enableGravatar).toBe(true);
        await new Promise<void>(resolve => setImmediate(resolve));
        expect(util.httpRequest).toHaveBeenCalledWith(jasmine.stringMatching(/^https:\/\/www\.gravatar\.com\/avatar\//), { encoding: null });
    });
});

describe('Typed async HTTP middleware', () => {
    it('forwards both asynchronous rejections and synchronous exceptions to next', async () => {
        const failure = new Error('failure');
        const next = jasmine.createSpy('next');
        const req = {} as HttpRequest, res = {} as HttpResponse;
        util.wrapAsync(() => Promise.reject(failure))(req, res, next);
        await Promise.resolve();
        expect(next).toHaveBeenCalledWith(failure);
        next.calls.reset();
        util.wrapAsync(() => {
            throw failure;
        })(req, res, next);
        expect(next).toHaveBeenCalledWith(failure);
    });
});
