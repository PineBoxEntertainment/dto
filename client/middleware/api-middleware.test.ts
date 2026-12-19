import $ from 'jquery';
import { applyMiddleware, createStore } from 'redux';
import type { Store } from 'redux';
import type { RootState } from '../reducers';
import type { AppAction } from '../reducers/actions';
import { withExtraArgument } from 'redux-thunk';
import rootReducer from '../reducers';
import callAPI from './api-middleware';
import { loginAccount } from '../ReduxActions/account';
import { loadDecks } from '../ReduxActions/deck';
import { loadCards } from '../ReduxActions/cards';
import { deleteBanlist } from '../ReduxActions/banlist';
import { decodeSuccess } from './responses';
import type { AppDispatch } from '../ReduxActions/types';
import type { UserDetails } from '../contracts/data';

jest.mock('jquery', () => ({ __esModule: true, default: { ajax: jest.fn() } }));
jest.mock('../ReduxActions/socket', () => ({ authenticateSocket: () => () => undefined }));

const ajax = jest.mocked($.ajax);
const user: UserDetails = { username: 'alice', email: 'alice@example.test', settings: {}, permissions: {},
    avatarLink: '', discord: {}, blockList: [] };
const refreshToken = { id: 'refresh-id', username: 'alice', token: 'refresh-secret' };

function setup() {
    const store: Store<RootState, AppAction> = createStore(rootReducer, applyMiddleware(withExtraArgument<RootState, AppAction>(), callAPI));
    store.dispatch({ type: 'SET_AUTH_TOKENS', token: 'old', refreshToken });
    // The base store declaration doesn't infer middleware dispatch extensions.
    const dispatch = store.dispatch as AppDispatch;
    return { store, dispatch };
}
beforeEach(() => {
    ajax.mockReset(); localStorage.clear();
});

test('successful login accepts validated credentials and preserves auth storage', async () => {
    const { dispatch, store } = setup();
    ajax.mockResolvedValueOnce({ success: true, user, token: 'new', refreshToken });
    await dispatch(loginAccount({ username: 'alice', password: 'secret' }));
    expect(ajax.mock.calls[0][1]?.headers).toBeUndefined();
    expect(store.getState().account).toMatchObject({ loggedIn: true, user });
    expect(localStorage.getItem('token')).toBe('new');
    expect(store.getState().api.LOGIN_ACCOUNT).toMatchObject({ loading: false, success: true });
});

test('skipAuth login rejection never attempts refresh', async () => {
    const { dispatch, store } = setup();
    ajax.mockRejectedValueOnce({ status: 401 });
    await dispatch(loginAccount({ username: 'alice', password: 'wrong' }));
    expect(ajax).toHaveBeenCalledTimes(1);
    expect(store.getState().api.LOGIN_ACCOUNT).toMatchObject({ status: 401, success: false });
});

test('expired token refreshes and retries exactly once without mutating descriptor options', async () => {
    const { dispatch, store } = setup();
    ajax.mockRejectedValueOnce({ status: 401 }).mockResolvedValueOnce({ success: true, token: 'new' })
        .mockResolvedValueOnce({ success: true, decks: [] });
    const action = loadDecks();
    const options = { ...action.APIParams };
    await dispatch(action);
    expect(ajax).toHaveBeenCalledTimes(3);
    expect(ajax.mock.calls[1][0]).toBe('/api/account/token');
    expect(ajax.mock.calls[1][1]?.data).toBe(JSON.stringify({ token: refreshToken }));
    expect(ajax.mock.calls[2][1]?.headers).toEqual({ Authorization: 'Bearer new' });
    expect(action.APIParams).toEqual(options);
    expect(store.getState().auth.token).toBe('new');
    expect(store.getState().api.REQUEST_DECKS).toMatchObject({ loading: false, success: true });
});

test.each([{ success: false, message: 'Expired' }, { success: true, token: 42 }])('rejected/malformed refresh redirects with an observable failure: %j', response => {
    return (async () => {
        const { dispatch, store } = setup();
        ajax.mockRejectedValueOnce({ status: 401 }).mockResolvedValueOnce(response);
        await dispatch(loadDecks());
        expect(ajax).toHaveBeenCalledTimes(2);
        expect(store.getState().navigation.path).toBe('/login');
        expect(store.getState().api.REQUEST_DECKS).toMatchObject({ status: 401, success: false });
    })();
});

test('refresh network rejection is handled and redirects instead of rejecting the thunk', async () => {
    const { dispatch, store } = setup();
    ajax.mockRejectedValueOnce({ status: 401 }).mockRejectedValueOnce(new Error('Offline'));
    await dispatch(loadDecks());
    expect(store.getState().navigation.path).toBe('/login');
    expect(store.getState().api.REQUEST_DECKS).toMatchObject({ status: 0, success: false });
});

test('failed retry is reported without a refresh loop', async () => {
    const { dispatch, store } = setup();
    ajax.mockRejectedValueOnce({ status: 401 }).mockResolvedValueOnce({ success: true, token: 'new' })
        .mockRejectedValueOnce({ status: 401 });
    await dispatch(loadDecks());
    expect(ajax).toHaveBeenCalledTimes(3);
    expect(store.getState().api.REQUEST_DECKS).toMatchObject({ status: 401, success: false });
});

test.each(['Bad input', { message: 'Bad input' }])('400 errors normalize string and object response bodies: %j', async responseJSON => {
    const { dispatch, store } = setup();
    ajax.mockRejectedValueOnce({ status: 400, responseJSON });
    await dispatch(loadDecks());
    expect(store.getState().api.REQUEST_DECKS).toMatchObject({ status: 400, message: 'Bad input', success: false });
});

test.each([null, 'text', { success: false, message: 'No decks' }, { success: true, decks: false },
    { success: true, decks: [{ name: 'Incomplete' }] }])('unknown or malformed successful response cannot enter state: %j', async response => {
    const { dispatch, store } = setup();
    ajax.mockResolvedValueOnce(response);
    await dispatch(loadDecks());
    expect(store.getState().cards.decks).toEqual([]);
    expect(store.getState().api.REQUEST_DECKS?.success).toBe(false);
});

test('cached catalogue skips the HTTP call', async () => {
    const { store, dispatch } = setup();
    store.dispatch({ type: 'RECEIVE_CARDS', response: { cards: {} } });
    await dispatch(loadCards());
    expect(ajax).not.toHaveBeenCalled();
});

test('validators reject incorrect nested optional card fields and incomplete login users', () => {
    expect(decodeSuccess('ACCOUNT_LOGGEDIN', { success: true, user: { username: 'alice' }, token: 'a', refreshToken })).toBeUndefined();
    expect(decodeSuccess('RECEIVE_CARDS', { success: true, cards: { bad: {
        code: 'bad', title: 'Bad', type: 'Dude', type_code: 'dude', cost: 'free'
    } } })).toBeUndefined();
});

test('admin lookup accepts legacy users without Discord and validates stored session dates', () => {
    const admin: Omit<UserDetails, 'discord'> & { discord?: UserDetails['discord'] } = { ...user };
    delete admin.discord;
    const response = { success: true, user: { ...admin, tokens: [{ _id: 'id', token: 'token', exp: '2026-10-18' }] } };
    expect(decodeSuccess('RECEIVE_FINDUSER', response)).toBeDefined();
    expect(decodeSuccess('RECEIVE_FINDUSER', { ...response, user: { ...admin, tokens: [{ exp: false }] } })).toBeUndefined();
});

test('ban deletion targets the banlist resource rather than deleting news', () => {
    expect(deleteBanlist('ban').APIParams).toMatchObject({ url: '/api/banlist/ban', type: 'DELETE' });
});

test('legacy standalone reference quantities normalize without mutating responses or relaxing catalogue types', () => {
    const outfit = Object.freeze({code:'01001',quantity:'1'});
    const response = {success:true,decks:[{_id:'solo',name:'Solo',standaloneDeckId:'testSolo',outfit,legend:null,drawCards:[]}]};
    const result = decodeSuccess('RECEIVE_STANDALONE_DECKS',response);
    expect(result).toMatchObject({response:{decks:[{outfit:{code:'01001',quantity:1},standaloneDeckId:'testSolo'}]}});
    expect(outfit.quantity).toBe('1');
    expect(decodeSuccess('RECEIVE_STANDALONE_DECKS',{...response,decks:[{...response.decks[0],outfit:{code:'01001',quantity:'invalid'}}]})).toBeUndefined();
    expect(decodeSuccess('RECEIVE_CARDS',{success:true,cards:{one:{code:'01001',title:'Outfit',type:'Outfit',type_code:'outfit',quantity:'1'}}})).toBeUndefined();
});
