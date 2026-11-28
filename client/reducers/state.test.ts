import rootReducer from './index';
import lobby from './lobby';
import cards from './cards';
import auth from './auth';
import api from './api';
import prompt from './prompt';
import user from './user';
import type { GameSummary, PendingGameState } from '../contracts/game';
import type { CardData, Deck, RestrictedList } from '../contracts/data';
import type { ClientSocket } from '../contracts/socket';
import type { LobbyState } from './state';

jest.mock('react-redux-toastr', () => ({ reducer: jest.requireActual('react-redux-toastr/lib/reducer').default }));

const game: PendingGameState = { id: 'one', name: 'Test', owner: 'alice', createdAt: '2026-10-18',
    players: { alice: { id: 'alice', name: 'alice', deck: {} } }, spectators: [] };
const initialLobby: LobbyState = { games: [], users: [], messages: [] };

test('initial root shape preserves absent authentication, loading and connection flags', () => {
    const state = rootReducer(undefined, { type: 'CLEAR_LINK_STATUS' });
    expect(Object.keys(state)).toEqual(['navigation', 'auth', 'cards', 'events', 'games', 'news', 'toastr',
        'api', 'admin', 'user', 'account', 'lobby', 'prompt']);
    expect(state.auth).toEqual({});
    expect(state.games).toEqual({});
    expect(state.cards).toEqual({ decks: [] });
    expect(state.lobby).toEqual(initialLobby);
});

test('API loading clears old messages and failure retains existing loading semantics', () => {
    const failed = api({}, { type: 'API_FAILURE', request: 'LOGIN_ACCOUNT', status: 401, message: 'Rejected' });
    const loading = api(failed, { type: 'API_LOADING', request: 'LOGIN_ACCOUNT' });
    expect(loading.LOGIN_ACCOUNT).toEqual({ status: undefined, message: undefined, loading: true });
    expect(api(loading, { type: 'API_LOADED', request: 'LOGIN_ACCOUNT' }).LOGIN_ACCOUNT)
        .toEqual({ status: undefined, message: undefined, loading: false, success: true });
});

test('auth persists and removes the existing token storage keys', () => {
    const refreshToken = { id: 'refresh', username: 'alice', token: 'refresh-secret' };
    const state = auth({}, { type: 'SET_AUTH_TOKENS', token: 'access', refreshToken });
    expect(localStorage.getItem('token')).toBe('access');
    expect(JSON.parse(localStorage.getItem('refreshToken') || '')).toEqual(refreshToken);
    expect(auth(state, { type: 'ACCOUNT_LOGGEDOUT', response: {} })).toEqual({ token: undefined, refreshToken: undefined });
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
});

test('signing in again resets the previous logout marker', () => {
    const loggedOut = rootReducer(undefined, { type: 'ACCOUNT_LOGGEDOUT', response: {} });
    const user = { username: 'alice', email: 'alice@example.test', settings: {}, permissions: {}, avatarLink: '', discord: {}, blockList: [] };
    expect(rootReducer(loggedOut, { type: 'ACCOUNT_AUTH_VERIFIED', response: { user } }).account.loggedOut).toBe(false);
});

test('lobby reconnecting action changes the connection flags', () => {
    expect(lobby({ ...initialLobby, connected: true }, { type: 'LOBBY_RECONNECTING' }))
        .toMatchObject({ connecting: true, connected: false });
});

test.each([undefined, 'missing', 'alice'])('left or absent player clears game without dereferencing it: %s', username => {
    const leftGame = { ...game, players: { alice: { ...game.players.alice, left: true } } };
    const next = lobby({ ...initialLobby, newGame: true, currentGame: game }, {
        type: 'LOBBY_MESSAGE_RECEIVED', message: 'gamestate', args: [leftGame, username]
    });
    expect(next.currentGame).toBeUndefined();
    expect(next.newGame).toBe(false);
});

test('player pending state and spectator state remain visible; disappearing list closes current game', () => {
    const pending = lobby(initialLobby, { type: 'LOBBY_MESSAGE_RECEIVED', message: 'gamestate', args: [game, 'alice'] });
    expect(pending.newGame).toBe(true);
    const watched = { ...game, spectators: [{ id: 'bob', name: 'bob' }] };
    expect(lobby(initialLobby, { type: 'LOBBY_MESSAGE_RECEIVED', message: 'gamestate', args: [watched, 'bob'] }).currentGame).toBe(watched);
    expect(lobby(pending, { type: 'LOBBY_MESSAGE_RECEIVED', message: 'games', args: [[]] }))
        .toMatchObject({ currentGame: undefined, newGame: false });
});

test('socket handle stays live across state updates', () => {
    const emit = jest.fn();
    const socket: ClientSocket = { emit, on: jest.fn(), off: jest.fn(), disconnect: jest.fn() };
    const state = lobby(initialLobby, { type: 'LOBBY_CONNECTING', socket });
    expect(state.socket).toBe(socket);
    expect(lobby(state, { type: 'CLEAR_CHAT_STATUS' }).socket).toBe(socket);
});

test('draft/empty deck selection preserves the existing empty status and clears selection', () => {
    const draft = cards(undefined, { type: 'ADD_DECK' });
    expect(draft.selectedDeck).toEqual({ name: 'New Deck', drawCards: [], plotCards: [], status: {} });
    const empty = cards(draft, { type: 'RECEIVE_DECKS', response: { decks: [] } });
    expect(empty.decks).toEqual([]);
    expect(empty).not.toHaveProperty('selectedDeck');
});

test('late card catalogue formats short references and validates with the installed helper', () => {
    const outfit: CardData = { code: 'outfit', title: 'Outfit', type: 'Outfit', type_code: 'outfit', wealth: 19 };
    const dude: CardData = { code: 'dude', title: 'Dude', type: 'Dude', type_code: 'dude', keywords: '', value: 'A', pack_code: 'test' };
    const deck: Deck = { name: 'Short references', outfit: { code: 'outfit' }, drawCards: [{ card: { code: 'dude' }, count: 1 }] };
    const restricted: RestrictedList = { _id: 'rules', name: 'Test', banned: [], restricted: [] };
    const loaded = cards({ decks: [], packs: [{ code: 'test', name: 'Test', available: '2020-01-01' }], restrictedList: [restricted] },
        { type: 'RECEIVE_DECKS', response: { decks: [deck] } });
    const formatted = cards(loaded, { type: 'RECEIVE_CARDS', response: { cards: { outfit, dude } } });
    expect(formatted.decks[0].outfit).toBe(outfit);
    expect(formatted.decks[0].drawCards[0].card).toBe(dude);
    expect(formatted.decks[0].status).toMatchObject({ basicRules: false, drawCount: 1, noBannedCards: true });
    const waiting = cards({ decks: [deck], cards: { outfit, dude }, restrictedList: [restricted] },
        { type: 'RECEIVE_DECKS', response: { decks: [deck] } });
    expect(waiting.decks[0].status).toEqual({});
    const packsLast = cards(waiting, { type: 'RECEIVE_PACKS', response: { packs: [{ code: 'test', name: 'Test', available: '2020-01-01' }] } });
    expect(packsLast.decks[0].status).toMatchObject({ drawCount: 1, noBannedCards: true });
});

test('clearing a timer cancels its callback and preserves explicit null state', () => {
    jest.useFakeTimers();
    const callback = jest.fn();
    const handle = window.setTimeout(callback, 10);
    const started = prompt({}, { type: 'START_ABILITY_TIMER', startTime: new Date(), limit: 1, handle });
    expect(prompt(started, { type: 'STOP_ABILITY_TIMER' })).toEqual({ timerStartTime: null, timerLimit: null, timerHandle: null });
    jest.runAllTimers();
    expect(callback).not.toHaveBeenCalled();
    jest.useRealTimers();
});

test('session removal arriving before session load leaves a safe empty list', () => {
    expect(user(undefined, { type: 'SESSION_REMOVED', response: { tokenId: 'old' } }).sessions).toEqual([]);
});

test('game list updates retain unrelated summaries', () => {
    const other: GameSummary = { ...game, id: 'two' };
    const next = lobby({ ...initialLobby, games: [game, other] }, { type: 'LOBBY_MESSAGE_RECEIVED',
        message: 'updategame', args: [[{ ...game, name: 'Renamed' }]] });
    expect(next.games.map(item => item.name)).toEqual(['Renamed', 'Test']);
});
