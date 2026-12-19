import { applyMiddleware, createStore } from 'redux';
import type { Middleware, Store, StoreEnhancer } from 'redux';
import { withExtraArgument } from 'redux-thunk';
import rootReducer from './reducers';
import type { RootState } from './reducers';
import type { AppAction } from './reducers/actions';
import type { AppDispatch } from './ReduxActions/types';
import api from './middleware/api-middleware';

export type AppStore = Omit<Store<RootState, AppAction>, 'dispatch'> & { dispatch: AppDispatch };

export function createAppStore(initialState?: RootState, extension?: StoreEnhancer, extra: Middleware<unknown, RootState>[] = []): AppStore {
    const middleware = applyMiddleware<AppDispatch, RootState>(withExtraArgument<RootState, AppAction>(), api, ...extra);
    const enhancer: StoreEnhancer<{dispatch: AppDispatch}> = extension ? next => middleware(extension(next)) : middleware;
    const reducer = (state: RootState | undefined = initialState, action: AppAction) => rootReducer(state, action);
    const store = createStore(reducer, enhancer);
    return store;
}
