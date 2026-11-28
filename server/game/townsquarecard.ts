import {TownSquareUUID} from './Constants/index.js';
import type {BoardGame, BoardDude, AdjacencyLocation} from './types/board.js';
import NullCard = require('./nullcard.js');

class TownsquareCard<Dude extends BoardDude = BoardDude, Game extends BoardGame<Dude> = BoardGame<Dude>> extends NullCard {
    game: Game;
    title: string;
    uuid: string;
    location: string;
    gamelocation: string;
    declare shootoutStatus?: (typeof import('./Constants/ShootoutStatuses.js'))[keyof typeof import('./Constants/ShootoutStatuses.js')];
    declare gameLocationObject?: AdjacencyLocation | null;
    constructor(game: Game) {
        super();
        this.game = game;
        this.title = 'Town Square';
        this.uuid = TownSquareUUID;
        this.location = 'play area';
        this.gamelocation = 'townsquare';
    }
    
    getType() {
        return 'townsquare';
    }

    getGameLocation() {
        return this.game.townsquare;
    }

    isAdjacent(targetUuid: string) {
        return this.game.townsquare.isAdjacent(targetUuid);
    }

    isNearby(targetUuid: string) {
        return this.gamelocation === targetUuid || this.isAdjacent(targetUuid);
    }

    isOutOfTown() {
        return false;
    }

    isPublic() {
        return true;
    }

    isPrivate() {
        return false;
    }

    isLocationCard() {
        return true;
    }

    adjacentLocations() { 
        return this.game.filterCardsInPlay(card => card.isLocationCard() && this.isAdjacent(card.uuid))
            .map(card => card.getGameLocation());
    }

    getShortSummary() {
        return {
            code: 'townsquare',
            title: 'Town Square',
            type: 'townsquare'
        };
    }
}

export = TownsquareCard;
