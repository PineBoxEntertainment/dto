import Raven from 'raven-js';
import createRavenMiddleware from 'raven-for-redux';
import type { RootState } from './reducers';
import { createAppStore } from './configureStore.base';

// Copy every changed branch: redacting a report must never mutate the live store.
export function redactState(state: RootState) {
    const safe: Omit<RootState, 'auth'> & { auth?: RootState['auth'] } = { ...state };
    delete safe.auth;
    const cards = { ...state.cards };
    delete cards.legends;
    delete cards.cards;
    delete cards.outfits;
    delete cards.packs;
    const account = { ...state.account };
    if(account.user) {
        const user: Omit<typeof account.user, 'email'> & { email?: string } = { ...account.user };
        delete user.email;
        return { ...safe, cards, account: { ...account, user } };
    }
    return { ...safe, cards, account };
}

export default function configureStore(initialState?: RootState) {
    return createAppStore(initialState, undefined, [createRavenMiddleware(Raven, { stateTransformer: redactState })]);
}
