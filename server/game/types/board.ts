import type {NullController, AdjacencyEffect} from './cardText.js';

export interface BoardController extends NullController {name?: string}
export interface AdjacencyLocation {
    uuid: string;
    attach(uuid: string, source: unknown, type: string): void;
    detach(uuid: string, source: unknown, type: string): void;
    isAdjacent(uuid: string): boolean | undefined;
}
export interface BoardCard {
    uuid: string;
    title?: string;
    owner: BoardController;
    controllingPlayer?: BoardController;
    controlDeterminator?: string;
    defaultAdjacencyEffects?: (AdjacencyEffect & {location: AdjacencyLocation})[];
    gameLocationObject?: AdjacencyLocation | null;
    getType(): string | undefined;
    hasKeyword(keyword: string): boolean;
}
export interface BoardDude extends BoardCard {
    controller: BoardController;
    gamelocation: string | null | undefined;
    getStat(stat: string | undefined): number | null | undefined;
    updateGameLocation(uuid: string): void;
    isLocationCard(): boolean;
    getGameLocation(): AdjacencyLocation | null | undefined;
}
export interface BoardGame<Card extends BoardDude = BoardDude> {
    shootout?: unknown;
    townsquare: AdjacencyLocation;
    findCardInPlayByUuid(uuid: string): Card | null | undefined;
    filterCardsInPlay(condition: (card: Card) => unknown): Card[];
}
