declare module 'townsquare-deck-helper' {
    type CardData = import('../contracts/data').CardData;
    type Deck = import('../contracts/data').Deck;
    type DeckStatus = import('../contracts/data').DeckStatus;
    type PackData = import('../contracts/data').PackData;
    type RestrictedList = import('../contracts/data').RestrictedList;
    export function formatDeckAsFullCards(deck: Omit<Deck, 'status'>, data: { cards: Record<string, CardData> }): Deck;
    export function formatDeckAsShortCards(deck: Omit<Deck, 'status'>): Deck;
    export function validateDeck(deck: Omit<Deck, 'status'>, options: { packs: PackData[]; restrictedLists: RestrictedList[] }): DeckStatus;
}
declare module 'townsquare-deck-helper/lib/RestrictedList' {
    export default class RestrictedList {
        constructor(rules: import('../contracts/data').RestrictedList);
        isCardRestricted(card: import('../contracts/data').CardReference): boolean;
    }
}
