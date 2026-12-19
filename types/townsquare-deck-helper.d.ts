declare module 'townsquare-deck-helper' {
    type CardData = import('../server/types/cards.js').CardData;
    type PackData = import('../server/types/cards.js').PackData;
    type EventData = import('../server/types/cards.js').EventData;
    type DeckData = import('../server/types/deck.js').DeckData;
    type DeckValidationStatus = import('../server/types/deck.js').DeckValidationStatus;
    export function formatDeckAsFullCards(deck: DeckData, options: { cards: Record<string, CardData> }): DeckData;
    export function validateDeck(deck: DeckData, options: {
        packs: PackData[];
        restrictedLists: (EventData | undefined)[];
        includeExtendedStatus: boolean;
    }): DeckValidationStatus;
}
