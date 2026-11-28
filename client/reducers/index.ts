import { combineReducers } from 'redux';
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
import {reducer as toastrReducer} from 'react-redux-toastr';
import type { ToastrState } from 'react-redux-toastr';
import type { AccountState, AdminState, ApiState, AuthState, CardsState, EventsState, GamesState,
    LobbyState, NavigationState, NewsState, PromptState, UserState } from './state';
import type { AppAction } from './actions';

export interface RootState {
    navigation: NavigationState;
    auth: AuthState;
    cards: CardsState;
    events: EventsState;
    games: GamesState;
    news: NewsState;
    toastr: ToastrState;
    api: ApiState;
    admin: AdminState;
    user: UserState;
    account: AccountState;
    lobby: LobbyState;
    prompt: PromptState;
}

const rootReducer = combineReducers<RootState, AppAction>({
    navigation, auth, cards, events, games, news, toastr: toastrReducer, api, admin, user, account, lobby, prompt
});

export default rootReducer;

