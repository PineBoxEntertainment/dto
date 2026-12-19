import type {PlayingType} from './reducers.js';
import type {MenuPromptProperties} from './prompts.js';

export interface GhostRockHolder {
    ghostrock: number;
    name?: string;
    title?: string;
    getGameElementType(): string;
    modifyGhostRock(amount: number): void;
}

export interface GhostRockSpend<Player = unknown, Context = unknown> {
    amount: number;
    player: Player;
    activePlayer?: Player;
    playingType?: PlayingType;
    context?: Context;
}

export interface GhostRockPaymentSource {
    readonly ghostrock: number;
    readonly name: string | undefined;
    modifyGhostRock(amount: number): void;
}

export interface GhostRockPayment {
    source: GhostRockPaymentSource;
    amount: number;
}

export interface GhostRockSpender<Player, Context> {
    getSpendableGhostRockSources(params: GhostRockSpend<Player, Context>): GhostRockPaymentSource[];
}

export interface GhostRockPromptGame<Player> {
    promptWithMenu(player: Player, context: object, properties: MenuPromptProperties): void;
}
