import type DudeCard = require('./dudecard.js');
import type Game = require('./game.js');
import Locations = require('./gamelocation.js');
import type {AdjacencyLocation, BoardController} from './types/board.js';
import type Player = require('./player.js');
import type {EngineCardData} from './types/physicalCards.js';
import DrawCard = require('./drawcard.js');

const AllowedConditionTypes = ['adjacent', 'prevent'];

class LocationCard extends DrawCard {
    gameLocationObject: Locations.GameLocation<DudeCard, Game, LocationCard> | null;
    defaultAdjacencyEffects: {location: AdjacencyLocation; source: unknown; type: string}[];
    declare productionToBeReceivedBy?: BoardController | null;

    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData);
        this.gameLocationObject = null;
        this.defaultAdjacencyEffects = [];
    }

    getGameLocation() {
        return this.gameLocationObject;
    }

    leavesPlay() {
        super.leavesPlay();
        this.gameLocationObject = null;
    }

    receiveProduction(player: Player) {
        if(this.owner.equals(player) || player.equals(this.productionToBeReceivedBy)) {
            return this.production;
        }
        return 0;
    }

    addAdjacencyLocation(location: AdjacencyLocation, source: unknown, type: string) {
        if(!AllowedConditionTypes.includes(type)) {
            return;
        }
        // gameLocationObject is null if deed was not yet placed in the 'play area'.
        // That is why we just put the adjacency effect to the array and the GameLocation
        // will be updated once it is created for this LocationCard.
        // Note: Order is important!
        if(!this.gameLocationObject) {
            this.defaultAdjacencyEffects.push({ location, source, type });
        } else {
            this.gameLocationObject.addAdjacency(location, source, type);
        }
    }

    removeAdjacencyLocation(location: AdjacencyLocation, source: unknown, type: string) {
        if(!AllowedConditionTypes.includes(type)) {
            return;
        }
        if(!this.gameLocationObject) {
            this.defaultAdjacencyEffects = this.defaultAdjacencyEffects.filter(adjEffect => adjEffect.location === location &&
                adjEffect.source === source && adjEffect.type === type);
        } else {
            this.gameLocationObject.removeAdjacency(location, source, type);
        }
    }

    addAdjacencyLocations(locations: AdjacencyLocation[], source: unknown, type: string) {
        if(!AllowedConditionTypes.includes(type)) {
            return;
        }
        locations.forEach(affectedLocation => this.addAdjacencyLocation(affectedLocation, source, type));
    }

    removeAdjacency(location: AdjacencyLocation, source: unknown, type: string) {
        if(!AllowedConditionTypes.includes(type)) {
            return;
        }
        if(!this.gameLocationObject) {
            throw new TypeError('Cannot detach adjacency before creating a location');
        }
        this.gameLocationObject.removeAdjacency(location, source, type);
    }

    removeAdjacencyLocations(locations: AdjacencyLocation[], source: unknown, type: string) {
        if(!AllowedConditionTypes.includes(type)) {
            return;
        }
        locations.forEach(affectedLocation => this.removeAdjacencyLocation(affectedLocation, source, type));
    }

    adjacentLocations() {
        if(!this.gameLocationObject) {
            return [];
        }
        const adjacentLocations = this.game.filterCardsInPlay((card: DrawCard) => card.isLocationCard() && this.isAdjacent(card.uuid)).
            map(card => card.getGameLocation());
        if(this.isAdjacent(this.game.townsquare.uuid)) {
            adjacentLocations.concat(this.game.townsquare);
        }
        return adjacentLocations;
    }

    addKeyword(keyword: string) {
        super.addKeyword(keyword);
        if(keyword === 'rowdy') {
            this.controlDeterminator = 'bullets';
        }
    }

    removeKeyword(keyword: string) {
        super.removeKeyword(keyword);
        if(!this.hasKeyword('rowdy')) {
            this.controlDeterminator = 'influence:deed';
        }
    }

    isLocationCard() {
        return true;
    }
}

export = LocationCard;
