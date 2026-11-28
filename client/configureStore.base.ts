import { applyMiddleware, compose, createStore } from 'redux';
import type { Middleware, Store, StoreEnhancer } from 'redux';
import thunk from 'redux-thunk';
import rootReducer from './reducers';
import type { RootState } from './reducers';
import type { AppAction } from './reducers/actions';
import type { AppDispatch } from './ReduxActions/types';
import api from './middleware/api-middleware';

export type AppStore = Omit<Store<RootState, AppAction>, 'dispatch'> & { dispatch: AppDispatch };

export function createAppStore(initialState?: RootState, extension?: StoreEnhancer, extra: Middleware<unknown, RootState>[] = []): AppStore {
    const enhancer = compose(applyMiddleware(thunk, api, ...extra), extension || (next => next));
    // Avoid Redux 4's recursive PreloadedState mapping over live sockets/cards.
    const reducer = (state: RootState | undefined = initialState, action: AppAction) => rootReducer(state, action);
    const store = createStore(reducer, enhancer);
    // Redux 4 cannot infer the thunk/API dispatch overloads from applyMiddleware.
    return store as AppStore;
}
