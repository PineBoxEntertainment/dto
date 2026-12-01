import type {BoardController, BoardCard, BoardDude, BoardGame, BoardSpatialCard} from '../../server/game/types/board.js';
import {GameLocation, TownSquare} from '../../server/game/gamelocation.js';
interface Fixture {
    alice: BoardController;
    bob: BoardController;
    game: ReturnType<typeof game>;
    homeCard: BoardCard;
    home: GameLocation;
    deedCard: BoardCard;
    deed: GameLocation
}

function player(name: string): BoardController {
    return {id: name, name, equals(other: unknown) {
        return other === this;
    }};
}
function locationCard(uuid: string, owner: BoardController, type = 'deed'): BoardCard {
    return {uuid, title: uuid, owner, controllingPlayer: owner, controlDeterminator: 'influence:deed', getType: () => type, hasKeyword: () => false};
}
function dude(uuid: string, controller: BoardController, stats: Record<string, number>): BoardDude {
    return {uuid, controller, owner: controller, title: uuid, gamelocation: '', controlDeterminator: 'influence:deed', getType: () => 'dude', getStat: stat => stat ? stats[stat] : undefined, hasKeyword: () => false, isLocationCard: () => false, getGameLocation: () => undefined, updateGameLocation(value: string) {
        this.gamelocation = value;
    }};
}
function game() {
    class BoardFixture implements BoardGame {
        cards: BoardSpatialCard[] = [];
        townsquare: TownSquare = new TownSquare(this);
        findCardInPlayByUuid(uuid: string) {
            return this.cards.find(card => card.uuid === uuid);
        }
        filterCardsInPlay(condition: (card: BoardSpatialCard) => unknown) {
            return this.cards.filter(condition);
        }
    }
    return new BoardFixture();
}

describe('Board location lifecycle', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.alice = player('Alice');
        this.bob = player('Bob');
        this.game = game();
        this.homeCard = locationCard('home', this.alice, 'outfit');
        this.home = new GameLocation(this.game, this.homeCard, null, 0);
        this.deedCard = locationCard('deed', this.alice);
        this.deed = new GameLocation(this.game, this.deedCard, this.home, 1);
    });

    it('links neighbors and Town Square in both directions and binds the source card', function(this: Fixture) {
        expect(this.deed.isAdjacent('home')).toBe(true);
        expect(this.home.isAdjacent('deed')).toBe(true);
        expect(this.deed.isAdjacent('townsquare')).toBe(true);
        expect(this.game.townsquare.isAdjacent('deed')).toBe(true);
        expect(this.deedCard.gameLocationObject).toBe(this.deed);
        expect(this.deed.uuid).toBe('deed');
        expect(this.deed.order).toBe(1);
    });

    it('lets the latest prevention effect mask adjacency and restores the earlier effect when removed', function(this: Fixture) {
        this.deed.addAdjacency(this.home, 'temporary', 'prevent');
        expect(this.deed.isAdjacent('home')).toBeUndefined();
        expect(this.home.isAdjacent('deed')).toBeUndefined();
        this.deed.removeAdjacency(this.home, 'temporary', 'prevent');
        expect(this.deed.isAdjacent('home')).toBe(true);
        this.deed.removeAdjacency(this.home, 'any', 'any');
        expect(this.deed.isAdjacent('home')).toBe(false);
        expect(this.home.isAdjacent('deed')).toBe(false);
    });

    it('applies default adjacency effects in their original order', function(this: Fixture) {
        const card = locationCard('remote', this.alice);
        card.defaultAdjacencyEffects = [{location: this.home, source: 'first', type: 'adjacent'}, {location: this.home, source: 'second', type: 'prevent'}];
        const location = new GameLocation(this.game, card, null, undefined);
        expect(location.adjacencyMap.get('home')).toEqual([{source: 'second', type: 'prevent'}, {source: 'first', type: 'adjacent'}]);
        expect(location.isAdjacent('townsquare')).toBe(false);
    });

    it('adds only dudes, tolerates missing occupants, and removes every matching occupant UUID', function(this: Fixture) {
        const card = dude('Jake', this.alice, {});
        this.game.cards.push(card);
        this.deed.addDude({...this.homeCard, controller: this.alice, gamelocation: '', updateGameLocation: () => {}, isLocationCard: () => true, getGameLocation: () => this.home, getStat: () => 0});
        this.deed.addDude(card);
        this.deed.addDude(card);
        this.deed.occupants.push('missing');
        expect(card.gamelocation).toBe('deed');
        expect(this.deed.getDudes()).toEqual([card, card]);
        expect(this.deed.getDudes(occupant => occupant.owner === this.bob)).toEqual([]);
        this.deed.removeDude(card);
        expect(card.gamelocation).toBeNull();
        expect(this.deed.occupants).toEqual(['missing']);
    });

    it('returns control to the owner on ties and uses a dude’s alternate control stat', function(this: Fixture) {
        const aliceStats = {'influence:deed': 2};
        const bobStats = {bullets: 2, 'influence:deed': 0};
        const first = dude('Alice dude', this.alice, aliceStats);
        const second = dude('Bob dude', this.bob, bobStats);
        second.controlDeterminator = 'bullets';
        this.game.cards.push(first, second);
        this.deed.addDude(first);
        this.deed.addDude(second);
        expect(this.deed.determineController()).toBe(this.alice);
        bobStats.bullets = 3;
        expect(this.deed.determineController()).toBe(this.bob);
        bobStats.bullets = 0;
        expect(this.deed.determineController()).toBe(this.alice);
    });

    it('identifies home locations by ownership and retains Town Square’s sentinel summary', function(this: Fixture) {
        expect(this.home.isHome(this.alice)).toBe(true);
        expect(this.home.isOpponentsHome(this.bob)).toBe(true);
        expect(this.deed.isDeed()).toBe(true);
        expect(this.game.townsquare.determineController()).toBeUndefined();
        expect(this.game.townsquare.locationCard.getGameLocation()).toBe(this.game.townsquare);
        expect(this.game.townsquare.locationCard.isNearby('townsquare')).toBe(true);
        expect(this.game.townsquare.locationCard.getShortSummary()).toEqual({code: 'townsquare', title: 'Town Square', type: 'townsquare'});
        expect(this.game.townsquare.north()).toBeUndefined();
        expect(this.game.townsquare.south()).toBeUndefined();
    });
});
