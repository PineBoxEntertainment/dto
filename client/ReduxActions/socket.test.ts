import io from 'socket.io-client';
import $ from 'jquery';
import { authenticate, logout } from './account';
import type { ClientEventArguments, ClientLifecycleEvents, Handoff, ServerToClientEvents } from '../contracts/socket';
import type { ManagedSocket, ManagerEvents } from '../contracts/transport';
import { createAppStore } from '../configureStore.base';
import { redactState } from '../configureStore.prod';
import { connectLobby, handoffReceived, sendGameMessage, sendSocketMessage } from './socket';
import { closeGameSocket, connectGameSocket, leaveGame } from './game';
import type { UserDetails } from '../contracts/data';
import version from '../version';

jest.mock('socket.io-client', () => ({ __esModule: true, default: { connect: jest.fn() } }));
jest.mock('jquery', () => ({ __esModule: true, default: { ajax: jest.fn() } }));

class Events<Shape extends object> {
    listeners = new Map<keyof Shape, Set<unknown>>();
    on<Event extends keyof Shape>(event: Event, listener: Shape[Event]): this {
        const handlers = this.listeners.get(event) || new Set<unknown>();
        handlers.add(listener);
        this.listeners.set(event, handlers);
        return this;
    }
    off<Event extends keyof Shape>(event: Event, listener: Shape[Event]): this {
        this.listeners.get(event)?.delete(listener);
        return this;
    }
    fire<Event extends keyof Shape>(event: Event, ...args: Shape[Event] extends (...args: infer Args) => void ? Args : never) {
        for(const handler of this.listeners.get(event) || []) {
            if(typeof handler === 'function') {
                // Stored callbacks are paired with this event by on().
                (handler as (...arguments_: unknown[]) => void)(...args);
            }
        }
    }
    count() {
        return [...this.listeners.values()].reduce((total, handlers) => total + handlers.size, 0);
    }
}
class TestSocket extends Events<ServerToClientEvents & ClientLifecycleEvents> implements ManagedSocket {
    io = new Events<ManagerEvents>();
    connected = false;
    sent: ClientEventArguments[] = [];
    disconnects = 0;
    emit(...args: ClientEventArguments): this {
        this.sent.push(args);
        return this;
    }
    disconnect(): this {
        this.disconnects++;
        this.connected = false;
        this.fire('disconnect', 'io client disconnect');
        return this;
    }
}
const connect = jest.mocked(io.connect);
const user: UserDetails = { username: 'alice', email: 'alice@example.test', settings: {}, permissions: {},
    avatarLink: '', discord: {}, blockList: [] };
const details: Handoff = { address: '127.0.0.1', port: 5000, protocol: 'http', name: 'node1', authToken: 'handoff', gameId: 'one' };

beforeEach(() => {
    jest.mocked($.ajax).mockReset();
    connect.mockReset(); localStorage.clear();
});

test('lobby uses version/token query and Manager reconnect events', () => {
    const socket = new TestSocket(); connect.mockReturnValueOnce(socket);
    const store = createAppStore();
    store.dispatch({ type: 'SET_AUTH_TOKENS', token: 'access' });
    store.dispatch(connectLobby());
    expect(connect.mock.calls[0][1]).toMatchObject({ forceNew: true, query: { token: 'access', version: version.releaseDate } });
    socket.fire('connect');
    expect(store.getState().lobby).toMatchObject({ connected: true, connecting: false });
    socket.io.fire('reconnect_attempt', 1);
    expect(store.getState().lobby).toMatchObject({ connected: false, connecting: true });
    socket.io.fire('reconnect', 1);
    expect(store.getState().lobby).toMatchObject({ connected: true, connecting: false });
});

test('replacing lobby removes exact listeners before disconnect; retired events cannot mutate state', () => {
    const first = new TestSocket(); const second = new TestSocket();
    connect.mockReturnValueOnce(first).mockReturnValueOnce(second);
    const store = createAppStore();
    store.dispatch(connectLobby());
    store.dispatch(connectLobby());
    expect(first.disconnects).toBe(1);
    expect(first.count()).toBe(0);
    expect(first.io.count()).toBe(0);
    second.fire('connect');
    first.fire('disconnect', 'transport close');
    first.io.fire('reconnect_attempt', 1);
    expect(store.getState().lobby).toMatchObject({ socket: second, connected: true, connecting: false });
});

test('handoff uses protocol/path/token and a duplicate while connecting reuses the connection', () => {
    const socket = new TestSocket(); connect.mockReturnValueOnce(socket);
    const store = createAppStore();
    store.dispatch(handoffReceived(details));
    expect(connect.mock.calls[0]).toEqual(['http://127.0.0.1:5000', expect.objectContaining({
        path: '/node1/socket.io', query: { token: 'handoff' }, reconnectionAttempts: 5, forceNew: true
    })]);
    expect(store.getState().games.socket).toBe(socket);
    store.dispatch(handoffReceived(details));
    expect(connect).toHaveBeenCalledTimes(1);
});

test.each([80, '80', 443, '443'])('handoff omits a standard port: %s', port => {
    const socket = new TestSocket(); connect.mockReturnValueOnce(socket);
    const store = createAppStore();
    store.dispatch(handoffReceived({ ...details, protocol: 'https', port }));
    expect(connect.mock.calls[0][0]).toBe('https://127.0.0.1');
});

test('handoff to a different game disposes old socket listeners and leaves the new game ID', () => {
    const first = new TestSocket(); const second = new TestSocket();
    connect.mockReturnValueOnce(first).mockReturnValueOnce(second);
    const store = createAppStore();
    store.dispatch(handoffReceived(details));
    first.fire('connect');
    store.dispatch(handoffReceived({ ...details, gameId: 'two', name: 'node2' }));
    expect(first.disconnects).toBe(1);
    expect(first.count() + first.io.count()).toBe(0);
    expect(store.getState().games).toMatchObject({ gameId: 'two', socket: second, connecting: true });
});

test('handoff for the same game on a new node replaces the connection', () => {
    const first = new TestSocket(); const second = new TestSocket();
    connect.mockReturnValueOnce(first).mockReturnValueOnce(second);
    const store = createAppStore();
    store.dispatch(handoffReceived(details));
    store.dispatch(handoffReceived({ ...details, name: 'node2' }));
    expect(connect).toHaveBeenCalledTimes(2);
    expect(first.disconnects).toBe(1);
    expect(store.getState().games.gameHost).toBe('http://127.0.0.1:5000/node2');
});

test('game Manager reconnect/failure events and current lobby error notification are wired', () => {
    const lobby = new TestSocket(); const game = new TestSocket();
    connect.mockReturnValueOnce(lobby).mockReturnValueOnce(game);
    const store = createAppStore();
    store.dispatch(connectLobby());
    store.dispatch(connectGameSocket('http://127.0.0.1:5000', 'node1'));
    game.fire('connect');
    game.io.fire('reconnect_attempt', 2);
    expect(store.getState().games).toMatchObject({ connecting: true, connected: false });
    game.io.fire('reconnect', 2);
    expect(store.getState().games).toMatchObject({ connecting: false, connected: true });
    game.fire('connect_error', new Error('Unavailable'));
    expect(lobby.sent).toContainEqual(['connectfailed']);
    game.io.fire('reconnect_failed');
    expect(store.getState().games).toMatchObject({ connecting: false, connected: false, gameHost: undefined });
});

test('keeps the game socket open until the worker confirms departure', () => {
    const game = new TestSocket();
    connect.mockReturnValueOnce(game);
    const store = createAppStore();
    store.dispatch(connectGameSocket('http://127.0.0.1:5000', 'node1'));
    store.dispatch(sendGameMessage('leavegame'));
    expect(game.sent).toContainEqual(['game', 'leavegame']);
    expect(game.disconnects).toBe(0);
    game.fire('cleargamestate');
    expect(game.disconnects).toBe(1);
    expect(store.getState().games.socket).toBeUndefined();
});

test('game state listener reads the current user rather than connection-time account state', () => {
    const game = new TestSocket(); connect.mockReturnValueOnce(game);
    const store = createAppStore();
    store.dispatch(connectGameSocket('http://127.0.0.1:5000', 'node1'));
    store.dispatch({ type: 'ACCOUNT_AUTH_VERIFIED', response: { user } });
    game.fire('gamestate', { id: 'one', name: 'Test', owner: 'alice', createdAt: '2026-10-18',
        players: { alice: { id: 'alice', name: 'alice', deck: {} } }, spectators: [] });
    expect(store.getState().lobby.currentGame?.id).toBe('one');
});

test('typed sends keep exact event/command argument order and tolerate disconnected state', () => {
    const lobby = new TestSocket(); const game = new TestSocket();
    connect.mockReturnValueOnce(lobby).mockReturnValueOnce(game);
    const store = createAppStore();
    store.dispatch(sendSocketMessage('lobbychat', 'before connection'));
    store.dispatch(sendGameMessage('shuffleDeck'));
    store.dispatch(connectLobby());
    store.dispatch(connectGameSocket('http://127.0.0.1:5000', 'node1'));
    store.dispatch(sendSocketMessage('selectdeck', 'game', 'deck', true));
    store.dispatch(sendGameMessage('drop', 'card', 'hand', null, null));
    expect(lobby.sent).toContainEqual(['selectdeck', 'game', 'deck', true]);
    expect(game.sent).toContainEqual(['game', 'drop', 'card', 'hand', null, null]);
});

test('leaving closes game transport/listeners and cancels the outstanding ability timer', () => {
    jest.useFakeTimers();
    const lobby = new TestSocket(); const game = new TestSocket();
    connect.mockReturnValueOnce(lobby).mockReturnValueOnce(game);
    const store = createAppStore();
    store.dispatch(connectLobby());
    store.dispatch(connectGameSocket('http://127.0.0.1:5000', 'node1'));
    const expired = jest.fn();
    store.dispatch({ type: 'START_ABILITY_TIMER', startTime: new Date(), limit: 1, handle: window.setTimeout(expired, 1000) });
    store.dispatch(leaveGame());
    expect(lobby.sent).toContainEqual(['leavegame']);
    expect(game.disconnects).toBe(1);
    expect(game.count() + game.io.count()).toBe(0);
    expect(store.getState().games.socket).toBeUndefined();
    jest.runAllTimers();
    expect(expired).not.toHaveBeenCalled();
    store.dispatch(closeGameSocket());
    jest.useRealTimers();
});

test('production state redaction tolerates an anonymous state and never deletes live fields', () => {
    const store = createAppStore();
    expect(() => redactState(store.getState())).not.toThrow();
    store.dispatch({ type: 'ACCOUNT_AUTH_VERIFIED', response: { user } });
    store.dispatch({ type: 'SET_AUTH_TOKENS', token: 'secret' });
    const state = store.getState();
    Object.freeze(state.cards); Object.freeze(state.account.user);
    const redacted = redactState(state);
    expect(redacted).not.toHaveProperty('auth');
    expect(redacted.account.user).not.toHaveProperty('email');
    expect(state.account.user?.email).toBe('alice@example.test');
    expect(state.auth.token).toBe('secret');
});

test('authentication waits for verification and never resends a rejected token', async () => {
    const socket = new TestSocket(); connect.mockReturnValueOnce(socket);
    const store = createAppStore();
    store.dispatch(connectLobby());
    store.dispatch({ type: 'SET_AUTH_TOKENS', token: 'old' });
    jest.mocked($.ajax).mockResolvedValueOnce({ success: false, message: 'Invalid token' });
    await store.dispatch(authenticate());
    expect(socket.sent).toEqual([]);
    jest.mocked($.ajax).mockResolvedValueOnce({ success: true, user });
    await store.dispatch(authenticate());
    expect(socket.sent).toEqual([['authenticate', 'old']]);
});

test('logout retires both transports and reconnects the lobby after token removal', async () => {
    const lobby = new TestSocket(); const game = new TestSocket(); const anonymous = new TestSocket();
    connect.mockReturnValueOnce(lobby).mockReturnValueOnce(game).mockReturnValueOnce(anonymous);
    const store = createAppStore();
    store.dispatch({ type: 'SET_AUTH_TOKENS', token: 'access', refreshToken: { id: 'id', username: 'alice', token: 'refresh' } });
    store.dispatch(connectLobby());
    store.dispatch(connectGameSocket('http://127.0.0.1:5000', 'node1'));
    jest.mocked($.ajax).mockResolvedValueOnce({ success: true });
    await store.dispatch(logout());
    expect(lobby.count() + lobby.io.count() + game.count() + game.io.count()).toBe(0);
    expect(store.getState().account.loggedOut).toBe(true);
    expect(store.getState().games.socket).toBeUndefined();
    expect(connect.mock.calls[2][1].query).toEqual({ version: version.releaseDate });
    expect(localStorage.getItem('token')).toBeNull();
});
