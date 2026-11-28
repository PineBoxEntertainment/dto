import type {DrawHandPlayer, DrawHandGame, SoloDrawHand} from './drawHands.js';
import type {PlayWindowCard, PlayWindowPlayer, PlayWindowGame, PlayWindowEvents} from './playWindows.js';
import type {PhaseName} from '../../types/cards.js';
import type {QueuedStep} from './pipeline.js';
import type {RoundPromptCard, RoundPromptPlayer, RoundPromptGame} from './roundPrompts.js';

export type PhaseIdentifier = PhaseName | 'setup';
// The phase pipeline itself does not require setup, upkeep, or play-window capabilities.
export interface PhaseParticipant {phase?: PhaseIdentifier | ''}
export interface PhaseFrameGame<Player extends PhaseParticipant> {
    currentPhase: string | undefined;
    getPlayers(): Player[];
    isPhaseSkipped(name: PhaseIdentifier): boolean;
    raiseEvent(name: 'onPhaseStarted' | 'onPhaseEnded' | 'onAtEndOfPhase', properties: {phase: PhaseIdentifier}): unknown;
    addAlert(type: string, format: string, ...args: unknown[]): unknown;
}

export interface PhaseCard extends RoundPromptCard, PlayWindowCard {
    options: {contains(name: string): unknown};
    applyAnyLocationPersistentEffects(): void;
    applyPersistentEffects(): void;
}
export interface PhasePlayer<Card extends PhaseCard = PhaseCard> extends RoundPromptPlayer<Card>, PlayWindowPlayer<Card>, DrawHandPlayer<Card> {
    phase: PhaseIdentifier | '' | undefined;
    cardsInPlay: Card[];
    outfit?: Card;
    legend?: Card;
    startingPosse: number | undefined;
    handSize: number;
    readyToStart?: boolean;
    debtor?: boolean;
    ghostrock: number;
    rankModifier: number;
    persistentRankModifier: number;
    getTotalControl(): number;
    getTotalInfluence(): number;
    getTotalRank(): number;
    getSpendableGhostRock(): number;
    modifyGhostRock(amount: number): void;
    redrawToHandSize(reason: PhaseName): void;
    unbootCard(card: Card): void;
    receiveProduction(): number;
    drawCardsToHand(amount: number): void;
    shuffleDrawDeck(): void;
}
export interface LowballResult<Player> {player: Player | undefined; onTiebreaker: boolean}
export interface PhaseEvents<Player> extends PlayWindowEvents<Player> {
    onPhaseStarted: {phase: PhaseIdentifier};
    onPhaseEnded: {phase: PhaseIdentifier};
    onAtEndOfPhase: {phase: PhaseIdentifier};
    onAtStartOfSundown: undefined;
    onSundownAfterVictoryCheck: undefined;
    onAfterHandRefill: {player: Player};
    onNightfallUnbooting: undefined;
    onPlayersAntedForLowball: {gamblingPhase: {lowballPot: number}};
    onLowballWinnerDetermined: {winner: Player};
    onProductionReceived: undefined;
    onSetupFinished: undefined;
    onDecksPrepared: undefined;
    onSetupDrawDeckShuffled: {player: Player};
    onHandsizeLimitChecked: undefined;
}
export interface PhaseGame<Card extends PhaseCard = PhaseCard, Player extends PhasePlayer<Card> = PhasePlayer<Card>> extends RoundPromptGame<Card, Player>, PlayWindowGame<Card, Player>, DrawHandGame<Card, Player> {
    automaton?: Player & import('./roundPrompts.js').SoloRoundChoices<Card, Player> & SoloDrawHand<Player> & {handlePlayWindow(window: import('./playWindows.js').PlayWindowState<Player>): unknown};
    currentPhase: PhaseIdentifier | '' | undefined;
    allCards: Card[];
    getPlayers(): Player[];
    isPhaseSkipped(name: PhaseIdentifier): boolean;
    raiseEvent<Name extends keyof PlayWindowEvents<Player>>(name: Name, properties: PlayWindowEvents<Player>[NoInfer<Name>]): void;
    raiseEvent<Name extends Exclude<keyof PhaseEvents<Player>, keyof PlayWindowEvents<Player>>>(name: Name, ...args: PhaseEvents<Player>[NoInfer<Name>] extends undefined ? [] : [PhaseEvents<Player>[NoInfer<Name>]]): void;
    addAlert(type: string, format: string, ...args: unknown[]): void;
    addMessage(format: string, ...args: unknown[]): void;
    queueStep(step: QueuedStep<Player, Card>): void;
    checkWinCondition(): void;
    recordWinner(player: Player, reason: string): void;
    endRound(): void;
    drawHands(amount?: number, context?: null, reason?: string): void;
    revealHands(): void;
    discardDrawHands(): void;
    resolveTiebreaker(first: Player, second: Player, lowball: boolean): {winner?: Player; decision: 'exact tie' | 'rank modifier' | 'tiebreaker'};
    setFirstPlayer(player: Player): void;
    gatherAllCards(): void;
    activatePersistentEffects(): void;
}
