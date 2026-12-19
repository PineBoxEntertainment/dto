import type { EventNode } from './events.js';
import type { EffectLocation } from './effects.js';

export type CardLocation = EffectLocation | 'out of game' | 'removed from game' | 'deck';
export type GameActionName = 'ace' | 'addBounty' | 'addToHand' | 'boot' | 'callout' | 'cancelEffects' | 'choose' | 'decreaseCasualties' | 'discard' | 'discardTopCards' | 'drawCards' | 'gainGhostRock' | 'handler' | 'increaseCasualties' | 'joinPosse' | 'lookAtHand' | 'moveBounty' | 'moveDude' | 'moveGhostRock' | 'placeToken' | 'putIntoPlay' | 'removeBounty' | 'removeFromGame' | 'removeFromPosse' | 'returnToHand' | 'revealTopCards' | 'search' | 'sendHome' | 'shuffle' | 'shuffleIntoDeck' | 'takeControl' | 'unboot';
export interface BountyCollector {modifyGhostRock(amount: number): unknown}
export interface ActionContext { player?: unknown; game?: unknown; source?: unknown; card?: unknown; ability?: import('./core.js').EngineFrame['ability'] }
export interface ActionOptions {
    isCardEffect?: boolean; force?: boolean;
    isCasualty?: boolean;
    isUpkeep?: boolean;
    removeAll?: boolean;
    amount?: number;
}
export type ActionCard = import('../drawcard.js');
export type ActionPlayer = import('../player.js');
export interface ActionProperties {
    card?: ActionCard;
    context?: ActionContext;
    options?: ActionOptions;
    force?: boolean;
}
export interface CardActionProperties extends ActionProperties { card: ActionCard }
export interface BountyCard extends ActionCard {
    bounty: number;
    increaseBounty(amount: number, maximum: number): void;
    decreaseBounty(amount: number | undefined): void;
}
export interface BountyProperties extends CardActionProperties {
    card: BountyCard;
    amount?: number;
    maxAmount?: number;
    reason?: 'default' | 'b&e';
}
export interface TokenProperties extends CardActionProperties { token: string; amount?: number }
export interface PlayerActionProperties extends ActionProperties { player: ActionPlayer }
export interface AmountProperties extends PlayerActionProperties { amount: number }
export interface DrawProperties extends AmountProperties { reason?: string; source?: ActionCard; target?: CardLocation }
export interface CasualtyProperties extends PlayerActionProperties { amount?: number }
export interface TransferProperties extends ActionProperties { from: ActionCard; to: ActionCard; amount?: number }
export interface BountyTransferProperties extends TransferProperties {from: BountyCard; to: BountyCard}
export interface CancelProperties extends ActionProperties { event: EventNode }
export interface RemoveProperties extends CardActionProperties { player?: ActionPlayer }
