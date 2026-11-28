import type { RootState } from '../reducers';
import type { AppAction } from '../reducers/actions';

export interface ApiParams {
    url: string;
    type?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    cache?: boolean;
    data?: string | Record<string, string | number>;
    contentType?: string;
    headers?: Record<string, string>;
}
interface ApiOptions {
    APIParams: ApiParams;
    shouldCallAPI?: (state: RootState) => boolean;
    skipAuth?: boolean;
}
export interface RequestSuccessTypes {
    REGISTER_ACCOUNT: 'ACCOUNT_REGISTERED';
    LOGIN_ACCOUNT: 'ACCOUNT_LOGGEDIN';
    LOGOUT_ACCOUNT: 'ACCOUNT_LOGGEDOUT';
    FORGOTPASSWORD_ACCOUNT: 'ACCOUNT_FORGOTPASSWORD';
    RESETPASSWORD_ACCOUNT: 'ACCOUNT_PASSWORDRESET';
    ACTIVATE_ACCOUNT: 'ACCOUNT_ACTIVATED';
    ACCOUNT_VERIFY_AUTH: 'ACCOUNT_AUTH_VERIFIED';
    ACCOUNT_UPDATE_AVATAR: 'ACCOUNT_AVATAR_UPDATE';
    REQUEST_FINDUSER: 'RECEIVE_FINDUSER';
    SAVE_USER: 'USER_SAVED';
    REQUEST_BANLIST: 'RECEIVE_BANLIST';
    ADD_BANLIST: 'BANLIST_ADDED';
    DELETE_BANLIST: 'BANLIST_DELETED';
    REQUEST_CARDS: 'RECEIVE_CARDS';
    REQUEST_PACKS: 'RECEIVE_PACKS';
    REQUEST_RESTRICTED_LIST: 'RECEIVE_RESTRICTED_LIST';
    REQUEST_STANDALONE_DECKS: 'RECEIVE_STANDALONE_DECKS';
    REQUEST_DECKS: 'RECEIVE_DECKS';
    REQUEST_DECK: 'RECEIVE_DECK';
    DELETE_DECK: 'DECK_DELETED';
    SAVE_DECK: 'DECK_SAVED';
    REQUEST_EVENTS: 'RECEIVE_EVENTS';
    DELETE_EVENT: 'EVENT_DELETED';
    SAVE_EVENT: 'EVENT_SAVED';
    REMOVE_MESSAGE: 'MESSAGE_REMOVED';
    REQUEST_NEWS: 'RECEIVE_NEWS';
    ADD_NEWS: 'NEWS_ADDED';
    SAVE_NEWS: 'NEWS_SAVED';
    DELETE_NEWS: 'NEWS_DELETED';
    REQUEST_SESSIONS: 'RECEIVE_SESSIONS';
    REMOVE_SESSION: 'SESSION_REMOVED';
    REQUEST_BLOCKLIST: 'RECEIVE_BLOCKLIST';
    ADD_BLOCKLIST: 'BLOCKLIST_ADDED';
    DELETE_BLOCKLIST: 'BLOCKLIST_DELETED';
    SAVE_PROFILE: 'PROFILE_SAVED';
}
export type ApiRequest = { [Request in keyof RequestSuccessTypes]: ApiOptions & {
    types: readonly [Request, RequestSuccessTypes[Request]];
} }[keyof RequestSuccessTypes];

export type AppThunk<Result = void> = (dispatch: AppDispatch, getState: () => RootState) => Result;
export interface AppDispatch {
    (action: AppAction): AppAction;
    (action: ApiRequest): Promise<void>;
    <Result>(action: AppThunk<Result>): Result;
}
