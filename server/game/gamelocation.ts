import NullLocation = require('./nulllocation.js');
import type {BoardGame, BoardCard, BoardDude, AdjacencyLocation} from './types/board.js';
import TownsquareCard = require('./townsquarecard.js');

/**
 * Base class representing a location on the game board.
 */
class GameLocation<Dude extends BoardDude = BoardDude, Game extends BoardGame<Dude> = BoardGame<Dude>, Card extends BoardCard = BoardCard> extends NullLocation<Dude> implements AdjacencyLocation {
    game: Game;
    card: Card;
    order: number | null | undefined;
    constructor(game: Game, locationCard: Card, neighbourLocation: AdjacencyLocation | null | undefined, order: number | null | undefined) {
        super();
        this.game = game;
        this.card = locationCard;
        /*Keeps track of location order on player street
          for flexbox order parameter info
          0 === outfit (on street) or townsquare
          >=1 === right of outfit
          <=-1 === left of outfit
        */
        this.order = order;
        if(neighbourLocation) {
            this.addAdjacency(neighbourLocation, 'game');
        }
        if(order !== null && order !== undefined) {
            this.addAdjacency(this.game.townsquare, 'game');
        }
        if(locationCard.defaultAdjacencyEffects) {
            locationCard.defaultAdjacencyEffects.forEach(adjacencyEffect =>
                this.addAdjacency(adjacencyEffect.location, adjacencyEffect.source, adjacencyEffect.type));
        }
        locationCard.gameLocationObject = this;
    }

    get locationCard() {
        return this.card;
    }

    set locationCard(card: Card) {
        this.card = card;
    }

    get uuid() {
        return this.locationCard.uuid;
    }

    get title() {
        return this.locationCard ? this.locationCard.title : '';
    }

    determineController(): Card['owner'] | Dude['controller'] | undefined {
        if(this.isTownSquare()) {
            // TODO M2 Harry Highbinder can control townsquare, needs to be implemented
            return;
        }
        const playersStats = new Map<string | undefined, number>();
        let playerWithMost: Card['owner'] | Dude['controller'] = this.locationCard.owner;
        let currentController: Card['owner'] | Dude['controller'] = this.locationCard.owner;
        const defaultDeterminator = this.locationCard.controlDeterminator;
        playersStats.set(this.locationCard.owner.name, 0);
        if(!this.locationCard.controllingPlayer) {
            throw new TypeError('A controlled location requires a controlling player');
        }
        playersStats.set(this.locationCard.controllingPlayer.name, 0);
        this.occupants.forEach(dudeUuid => {
            const dude = this.findOccupant(dudeUuid);
            if(dude) {
                let determinator = defaultDeterminator;
                if(dude.controlDeterminator !== 'influence:deed') {
                    determinator = dude.controlDeterminator;
                }
                const amount = Number(dude.getStat(determinator));
                if(amount > 0) {
                    const currentAmount = playersStats.get(dude.controller.name) || 0;
                    playersStats.set(dude.controller.name, currentAmount + amount);
                    if(dude.controller.name === playerWithMost.name) {
                        currentController = dude.controller;
                    } else if(Number(playersStats.get(dude.controller.name)) > Number(playersStats.get(playerWithMost.name))) {
                        playerWithMost = dude.controller;
                        currentController = dude.controller;
                    } else if(playersStats.get(dude.controller.name) === playersStats.get(playerWithMost.name)) {
                        currentController = this.locationCard.owner;
                    }
                }
            }
        });
        return currentController;
    }

    private findOccupant(uuid: string): Dude | undefined {
        const card = this.game.findCardInPlayByUuid(uuid);
        if(!card || !('getStat' in card) || typeof card.getStat !== 'function') {
            return;
        }
        // Occupant UUIDs are registered by addDude, which accepts this location's Dude subtype.
        return card as Dude;
    }

    getDudes(condition: (card: Dude) => boolean = () => true) {
        return this.occupants.map(dudeUuid =>
            this.findOccupant(dudeUuid)).filter((dude): dude is Dude => !!dude && condition(dude));
    }

    isAdjacent(uuid: string) {
        const adjacency = this.adjacencyMap.get(uuid);
        if(!adjacency) {
            return false;
        }

        if(adjacency[0].type === 'adjacent') {
            return true;
        }
    }

    isTownSquare() {
        return false;
    }

    isOutfit() {
        return this.locationCard && this.locationCard.getType() === 'outfit';
    }

    isDeed() {
        return this.locationCard && this.locationCard.getType() === 'deed';
    }

    isHome(player: unknown) {
        return this.isOutfit() && this.locationCard.owner === player;
    }

    isOutOfTown() {
        return this.locationCard.hasKeyword('out of town');
    }

    isOpponentsHome(player: unknown) {
        return this.isOutfit() && this.locationCard.owner !== player;
    }

    addAdjacency(location: AdjacencyLocation, source: unknown, type = 'adjacent') {
        this.attach(location.uuid, source, type);
        location.attach(this.locationCard.uuid, source, type);
    }

    removeAdjacency(location: AdjacencyLocation, source: unknown, type = 'adjacent') {
        this.detach(location.uuid, source, type);
        location.detach(this.locationCard.uuid, source, type);
    }

    attach(uuid: string, source: unknown, type: string) {
        const adjacency = this.adjacencyMap.get(uuid) || [];
        adjacency.unshift({ source: source, type: type });
        this.adjacencyMap.set(uuid, adjacency);
    }

    detach(uuid: string, source: unknown, type: string) {
        let adjacency = this.adjacencyMap.get(uuid);
        if(!adjacency) {
            return;
        }
        adjacency = adjacency.filter(adjItem => (source !== 'any' && adjItem.source !== source) || (type !== 'any' && adjItem.type !== type));
        if(adjacency.length === 0) {
            this.adjacencyMap.delete(uuid);
        } else {
            this.adjacencyMap.set(uuid, adjacency);
        }
    }

    addDude(card: Dude | null | undefined) {
        if(!card || card.getType() !== 'dude') {
            return;
        }
        card.updateGameLocation(this.locationCard.uuid);
        this.occupants.push(card.uuid);
    }

    removeDude(card: Dude | null | undefined) {
        if(!card || !this.occupants.includes(card.uuid)) {
            return;
        }
        card.gamelocation = null;
        this.occupants = this.occupants.filter(c => c !== card.uuid);
    }
}

/**
 * Singleton class representing the Town Square.
 * Generates with its own ID and at order 0 in the
 * central game flex box
 */
class TownSquare<Dude extends BoardDude = BoardDude, Game extends BoardGame<Dude> = BoardGame<Dude>> extends GameLocation<Dude, Game, TownsquareCard<Dude, Game>> {
    key: string;
    constructor(game: Game) {
        super(game, new TownsquareCard<Dude, Game>(game), null, null);
        this.key = 'townsquare';
    }

    isTownSquare() {
        return true;
    }

    determineController(): Dude['controller'] | undefined {
        if(!this.locationCard.controllable) {
            return;
        }
        const totals = new Map<Dude['controller'], number>();
        for(const dude of this.getDudes()) {
            const influence = Number(dude.getStat('influence'));
            if(Number.isFinite(influence) && influence > 0) {
                totals.set(dude.controller, (totals.get(dude.controller) || 0) + influence);
            }
        }
        let highest = 0;
        let controller: Dude['controller'] | undefined;
        for(const [player, influence] of totals) {
            if(influence > highest) {
                highest = influence;
                controller = player;
            } else if(influence === highest) {
                controller = undefined;
            }
        }
        return controller;
    }

    north() {
        for(const [key, value] of this.adjacencyMap.entries()) {
            if(typeof value === 'string' && value === 'north') {
                return key;
            }
        }
    }

    south() {
        for(const [key, value] of this.adjacencyMap.entries()) {
            if(typeof value === 'string' && value === 'south') {
                return key;
            }
        }
    }
}

type LocationInstance<Dude extends BoardDude, Game extends BoardGame<Dude>, Card extends BoardCard> = GameLocation<Dude, Game, Card>;
type SquareInstance<Dude extends BoardDude, Game extends BoardGame<Dude>> = TownSquare<Dude, Game>;
const Constructors = {GameLocation, TownSquare};
// This namespace preserves the direct CommonJS object with constructor values
// and their generic instance types under the same property names.
// eslint-disable-next-line @typescript-eslint/no-namespace -- CommonJS value/type export contract.
namespace Locations {
    export const GameLocation = Constructors.GameLocation;
    export type GameLocation<Dude extends BoardDude = BoardDude, Game extends BoardGame<Dude> = BoardGame<Dude>, Card extends BoardCard = BoardCard> = LocationInstance<Dude, Game, Card>;
    export const TownSquare = Constructors.TownSquare;
    export type TownSquare<Dude extends BoardDude = BoardDude, Game extends BoardGame<Dude> = BoardGame<Dude>> = SquareInstance<Dude, Game>;
}

export = Locations;
