import type {PromptPlayer, UiPromptGame, NonChoosingOpponent} from './prompts.js';
import type {NumericStat} from './physicalCards.js';
export interface DrawHandCard {location: string | undefined}
export interface DrawHandPlayer<Card extends DrawHandCard> extends PromptPlayer<Card> {
    drawHand: Card[];
    drawHandSelected?: boolean;
    redrawBonus: number;
    selectCard?: boolean;
    drawCardsToDrawHand(amount: number): {thenExecute(handler: () => unknown): unknown};
    discardCards(cards: Card[], callback?: () => void, options?: {isUpkeep: boolean}): void;
    hasCardsToDraw(): number | boolean;
    setSelectedCards(cards: Card[]): void;
    setSelectableCards(cards: Card[]): void;
    clearSelectedCards(): void;
    clearSelectableCards(): void;
}
export interface DrawCount<Player> {player: Player; number: number; redraw?: NumericStat; handDrawn?: boolean; handRedrawn?: boolean}
export interface SoloDrawHand<Player> {getOpponent(): Player | NonChoosingOpponent; makeDrawHand(number: number, redraw: NumericStat): unknown}
export interface DrawHandGame<Card extends DrawHandCard, Player extends DrawHandPlayer<Card>> extends UiPromptGame<Player> {
    currentPhase?: string;
    automaton?: Player & SoloDrawHand<Player>;
    getPlayers(): Player[];
    addMessage(format: string, ...args: unknown[]): void;
}
