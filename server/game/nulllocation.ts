import type {AdjacencyEffect} from './types/cardText.js';

class NullLocation<Card = unknown> {
    get uuid(): string | undefined {
        return undefined;
    }
    adjacencyMap: Map<string, AdjacencyEffect[]>;
    occupants: string[];
    constructor() {
        this.adjacencyMap = new Map();
        this.occupants = [];
    }

    getDudes(_condition?: (card: Card) => unknown): Card[] {
        return [];
    }

    isAdjacent(_uuid?: string): boolean | undefined {
        return false;
    }

    isTownSquare() {
        return false;
    }

    isOutfit() {
        return false;
    }

    isDeed() {
        return false;
    }

    isHome(_player?: unknown) {
        return false;
    }

    isOutOfTown() {
        return false;
    }

    isOpponentsHome(_player?: unknown) {
        return false;
    }
}

export = NullLocation;
