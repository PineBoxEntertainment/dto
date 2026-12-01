import type { StoreEnhancer } from 'redux';
import type { RootState } from './reducers';
import rootReducer from './reducers';
import { createAppStore } from './configureStore.base';

declare const module: { hot?: { accept(path: string, callback: () => void): void } };
declare function require(path: './reducers'): { default: typeof rootReducer };

export default function configureStore(initialState?: RootState) {
    const browser = typeof window === 'undefined' ? undefined : window as Window & {
        __REDUX_DEVTOOLS_EXTENSION__?: () => StoreEnhancer;
    };
    const store = createAppStore(initialState, browser?.__REDUX_DEVTOOLS_EXTENSION__?.());
    if(module.hot) {
        module.hot.accept('./reducers', () => store.replaceReducer(require('./reducers').default));
    }
    return store;
}
