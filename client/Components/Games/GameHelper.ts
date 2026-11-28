import { cardSetLabel } from '../Decks/DeckHelper';

export function createGameTitle(gameName: string, eventName?: string, cardSet?: string) {
    return eventName ? `${eventName} - ${gameName}` : `${cardSetLabel(cardSet)} - ${gameName}`;
}
