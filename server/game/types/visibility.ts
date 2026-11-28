import type { MatchingController } from './selectors.js';

export interface VisibilityCard {
    location?: string;
    facedown?: boolean;
    controller: MatchingController;
    getType(): string | undefined;
}
export interface VisibilityPlayer {
    drawHandRevealed?: boolean;
    showDeck?: boolean;
    readyToStart?: boolean;
    isSpectator(): boolean;
}
export interface VisibilityGame<Player> {
    currentPhase?: string;
    showHand?: boolean;
    getPlayers(): Player[];
    isSolo(): boolean;
}
export type VisibilityRule<Card, Player> = (card: Card, player: Player) => boolean | null | undefined;
