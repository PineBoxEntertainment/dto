import type {PromptCard, ChoosingPlayer, PlayerOrderGame, MenuPromptProperties, PromptButton} from './prompts.js';
import type {QueuedStep} from './pipeline.js';
import type {CardLocation} from './gameActions.js';
export interface PlayWindowCard extends PromptCard {
    location: string | undefined;
    cardData: {scripted?: boolean};
    hasKeyword(keyword: string): boolean;
    isTaoTechnique?(): boolean;
}
export interface PlayWindowPlayer<Card extends PlayWindowCard> extends ChoosingPlayer<Card> {
    unscriptedCardPlayed?: Card | null;
    unscriptedPull?: {pullingDude?: Card | null; isSuccessful?: boolean | null} | null;
    handleTaoTechniques(card: Card, dude: Card | null | undefined, successful: boolean | null | undefined): void;
    moveCard(card: Card, location: CardLocation): void;
    isInCheck(): boolean;
    checkAndPerformCombo(): void;
}
export interface PlayWindowState<Player> {name: string; readonly currentPlayer?: Player | null; markActionAsTaken(player: Player): unknown}
export interface PlayWindowEvents<Player> {
    onPlayWindowOpened: {playWindow: PlayWindowState<Player>};
    onPlayWindowClosed: {playWindow: PlayWindowState<Player>};
    onPassAction: {playWindow: PlayWindowState<Player>; player?: Player | null};
}
export interface PlayWindowGame<Card extends PlayWindowCard, Player extends PlayWindowPlayer<Card>> extends PlayerOrderGame<Player> {
    automaton?: Player & {handlePlayWindow(window: PlayWindowState<Player>): unknown};
    currentPlayWindow?: PlayWindowState<Player> | null;
    shootout?: {checkEndCondition(): boolean} | null;
    checkWinCondition(): void;
    addMessage(format: string, ...args: unknown[]): void;
    raiseEvent<Name extends keyof PlayWindowEvents<Player>>(name: Name, properties: PlayWindowEvents<Player>[NoInfer<Name>]): void;
    promptForYesNo(player: Player, properties: {title: string; onYes(player: Player): unknown}): void;
    queueStep(step: QueuedStep<Player, Card>): void;
    promptWithMenu(player: Player, context: object, properties: MenuPromptProperties<Card>): void;
}
export interface OutOfOrderContext<Player> {onMakePlayDone(): boolean; onPassOutOfOrder(player: Player): boolean}
export interface OutOfOrderProperties<Card> {buttons?: (Omit<PromptButton<Card>, 'method'> & {method?: 'onMakePlayDone' | 'onPassOutOfOrder'})[]; noCancelButton?: boolean; title?: string}
