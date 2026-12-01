import type { AppAction } from '../reducers/actions';
import type { ApiRequest } from './types';
import type { Deck } from '../contracts/data';
import type { EditableDeck } from '../reducers/state';
import { formatDeckAsShortCards } from 'townsquare-deck-helper';

export function loadDecks(): ApiRequest {
    return {
        types: ['REQUEST_DECKS', 'RECEIVE_DECKS'],
        shouldCallAPI: (state) => {
            return state.cards.singleDeck || state.cards.decks.length === 0;
        },
        APIParams: { url: '/api/decks', cache: false }
    };
}

export function loadDeck(deckId: string): ApiRequest {
    return {
        types: ['REQUEST_DECK', 'RECEIVE_DECK'],
        shouldCallAPI: (state) => {
            const ret = state.cards.decks.length === 0 || !state.cards.decks.some(deck => {
                return deck._id === deckId;
            });

            return ret;
        },
        APIParams: { url: `/api/decks/${deckId}`, cache: false }
    };
}

export function selectDeck(deck: EditableDeck): AppAction {
    return {
        type: 'SELECT_DECK',
        deck: deck
    };
}

export function addDeck(): AppAction {
    return {
        type: 'ADD_DECK'
    };
}

export function updateDeck(deck: EditableDeck): AppAction {
    return {
        type: 'UPDATE_DECK',
        deck: deck
    };
}

export function deleteDeck(deck: EditableDeck): ApiRequest {
    return {
        types: ['DELETE_DECK', 'DECK_DELETED'],
        shouldCallAPI: () => true,
        APIParams: {
            url: `/api/decks/${deck._id}`,
            type: 'DELETE'
        }
    };
}

export function saveDeck(deck: Omit<Deck, 'status'>): ApiRequest {
    const formattedDeck = { ...formatDeckAsShortCards(deck), deckName: deck.name };

    const str = JSON.stringify({
        deck: formattedDeck
    });

    return {
        types: ['SAVE_DECK', 'DECK_SAVED'],
        shouldCallAPI: () => true,
        APIParams: {
            url: `/api/decks/${(deck._id || '')}`,
            type: deck._id ? 'PUT' : 'POST',
            data: str
        }
    };
}

export function clearDeckStatus(): AppAction {
    return {
        type: 'CLEAR_DECK_STATUS'
    };
}
