import type {SelectableCard} from './selectors.js';
import type {PromptPlayer, PlayerOrderGame, CardSelectionProperties, MenuPromptProperties} from './prompts.js';
import type {PlayingType} from './reducers.js';

export interface RoundPromptCard extends SelectableCard {
    location: string | undefined;
    code?: string;
    upkeep?: number | null;
    startingSize: number;
    startingCondition(): boolean;
    isCore(): boolean;
    getCoreFaction?(): string;
    isScripted(): boolean | undefined;
}
export interface RoundPromptPlayer<Card extends RoundPromptCard = RoundPromptCard> extends PromptPlayer<Card> {
    cardsInPlay: Card[];
    hand: Card[];
    handSize: number;
    ghostrock: number;
    availableGrifterActions: number;
    posse?: boolean;
    passTurn?: boolean;
    upkeepPaid?: boolean;
    selectCard?: boolean;
    equals(other: unknown): boolean | null | undefined;
    getFaction(): string | 0 | undefined;
    createContext(): object;
    getReducedCost(playingType: PlayingType, card: Card, context: object): number;
    startPosse(): void;
    getNumberOfDiscardsAtNightfall(): number;
    discardAllDuringNightfall(): boolean | null | undefined;
    isOverHandsizeLimit(): boolean;
    discardCards(cards: Card[], callback?: () => void, options?: {isUpkeep: boolean}): void;
    determineUpkeep(cards: Card[]): number;
    payUpkeep(amount: number): void;
    setSelectedCards(cards: Card[]): void;
    clearSelectedCards(): void;
    setSelectableCards(cards: Card[]): void;
    clearSelectableCards(): void;
}
export interface SoloRoundChoices<Card, Player> {
    getOpponent(): Player | import('./prompts.js').NonChoosingOpponent;
    getCardsToDiscardOnNightfall(): Card[];
    getCardsToDiscardDownToHandSize(): Card[];
    getCardsToDiscardForUpkeep(cards: Card[]): Card[] | undefined;
}
export interface RoundPromptGame<Card extends RoundPromptCard = RoundPromptCard,
    Player extends RoundPromptPlayer<Card> = RoundPromptPlayer<Card>> extends PlayerOrderGame<Player> {
    automaton?: Player & SoloRoundChoices<Card, Player>;
    promptForSelect(player: Player, properties: CardSelectionProperties<Card, Player, undefined>): void;
    promptWithMenu(player: Player, context: object, properties: MenuPromptProperties<Card>): void;
    queueSimpleStep(handler: () => void): void;
    raiseEvent(name: 'onHandsizeLimitChecked'): void;
    addMessage(format: string, ...args: unknown[]): void;
    addAlert(type: string, format: string, ...args: unknown[]): void;
}

export function requireAutomaton<Card extends RoundPromptCard, Player extends RoundPromptPlayer<Card>>(
    game: RoundPromptGame<Card, Player>): Player & SoloRoundChoices<Card, Player> {
    if(!game.automaton) {
        throw new TypeError('Solo round prompt requires an automaton');
    }
    return game.automaton;
}
export function requireCardArray<Card>(cards: Card | Card[] | undefined): Card[] {
    if(!Array.isArray(cards)) {
        throw new TypeError('Round discard selection requires an array');
    }
    return cards;
}
