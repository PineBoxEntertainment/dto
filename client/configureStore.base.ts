import { applyMiddleware, createStore } from 'redux';
import type { Middleware, Store, StoreEnhancer } from 'redux';
import { thunk } from 'redux-thunk';
import rootReducer from './reducers';
import type { RootState } from './reducers';
import type { AppAction } from './reducers/actions';
import type { AppDispatch } from './ReduxActions/types';
import api from './middleware/api-middleware';

export type AppStore = Omit<Store<RootState, AppAction>, 'dispatch'> & { dispatch: AppDispatch };

export function createAppStore(initialState?: RootState, extension?: StoreEnhancer, extra: Middleware<unknown, RootState>[] = []): AppStore {
    const middleware = applyMiddleware(thunk, api, ...extra);
    const enhancer: StoreEnhancer = extension ? next => middleware(extension(next)) : middleware;
    const reducer = (state: RootState | undefined = initialState, action: AppAction) => rootReducer(state, action);
    const store = createStore(reducer, enhancer);
    // API descriptors and thunks share the typed application dispatch overloads.
    return store as AppStore;
}
