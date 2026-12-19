import { combineReducers } from 'redux';
import type { AppAction } from './actions';
import navigation from './navigation';
import auth from './auth';
import cards from './cards';
import events from './events';
import games from './games';
import news from './news';
import api from './api';
import admin from './admin';
import user from './user';
import account from './account';
import lobby from './lobby';
import prompt from './prompt';
import type { AccountState, AdminState, ApiState, AuthState, CardsState, EventsState, GamesState,
    LobbyState, NavigationState, NewsState, PromptState, UserState } from './state';

export interface RootState {
    navigation: NavigationState;
    auth: AuthState;
    cards: CardsState;
    events: EventsState;
    games: GamesState;
    news: NewsState;
    api: ApiState;
    admin: AdminState;
    user: UserState;
    account: AccountState;
    lobby: LobbyState;
    prompt: PromptState;
}

const combinedReducer = combineReducers({
    navigation, auth, cards, events, games, news, api, admin, user, account, lobby, prompt
});

export default function rootReducer(state: RootState | undefined, action: AppAction): RootState {
    return combinedReducer(state, action);
}
