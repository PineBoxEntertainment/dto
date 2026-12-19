import {player as playerFixture, spiedGame} from '../../helpers/fixtures.js';

import type Player from '../../../server/game/player.js';
import type Game from '../../../server/game/game.js';
import type {EngineCardData} from '../../../server/game/types/physicalCards.js';
interface Fixture {
    game: Game;
    owner: Player;
    makeCard(data?: EngineCardData): BaseCard
}
import BaseCard = require('../../../server/game/basecard.js');

describe('Physical card data and stat state', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = spiedGame(['on', 'removeListener', 'raiseEvent']);
        this.owner = playerFixture(this.game);
        this.makeCard = (data: EngineCardData = {}) => new BaseCard(this.owner, data);
    });

    it('keeps absent printed stats and metadata absent', function(this: Fixture) {
        const card = this.makeCard({type: 'outfit'});
        expect(card.code).toBeUndefined();
        expect(card.title).toBeUndefined();
        expect(card.getType()).toBeUndefined();
        expect(card.value).toBeUndefined();
        expect(card.bullets).toBeUndefined();
        expect(card.influence).toBeUndefined();
        expect(card.production).toBeUndefined();
        expect(card.gang_code).toEqual([undefined]);
        card.modifyBullets(1);
        expect(card.bullets).toBeNaN();
        expect(this.game.raiseEvent).toHaveBeenCalledWith('onCardBulletsChanged', {
            card, amount: 1, applying: true, fromEffect: false
        });
    });

    it('preserves null stats until arithmetic and clamps value using the current rules', function(this: Fixture) {
        const card = this.makeCard({rank: null, bullets: null, influence: null, production: null});
        expect(card.value).toBe(1);
        expect(card.bullets).toBeNull();
        expect(card.influence).toBeNull();
        expect(card.production).toBeNull();
        card.modifyBullets(2);
        card.modifyInfluence(3);
        card.modifyProduction(4);
        expect(card.bullets).toBe(2);
        expect(card.influence).toBe(3);
        expect(card.production).toBe(4);
    });

    it('resets permanent modifiers while retaining temporary changes', function(this: Fixture) {
        const card = this.makeCard({rank: 7, bullets: 2, influence: 1, production: 2});
        card.modifyValue(2);
        card.modifyValue(-1, true, true);
        card.modifyBullets(1);
        card.modifyBullets(2, true, true);
        card.modifyInfluence(2);
        card.modifyProduction(3);
        card.resetStats();
        expect([card.value, card.bullets, card.influence, card.production]).toEqual([6, 4, 1, 2]);
        expect([card.permanentValue, card.permanentBullets, card.permanentInfluence, card.permanentProduction]).toEqual([0, 0, 0, 0]);
    });

    it('keeps suit source precedence and restores the printed suit', function(this: Fixture) {
        const card = this.makeCard({suit: 'Hearts'});
        const first = {};
        const second = {};
        card.addSuitEffect(first, 'spades');
        card.addSuitEffect(second, 'clubs');
        expect(card.suit).toBe('Clubs');
        card.removeSuitEffect(second);
        expect(card.suit).toBe('Spades');
        card.removeSuitEffect(first);
        expect(card.suit).toBe('Hearts');
        expect(card.getPrintedStat('suit')).toBe('Hearts');
    });

    it('retains the distinct legacy X and dash conversions', function(this: Fixture) {
        const card = this.makeCard({cost: 'X'});
        expect(card.getPrintedNumberFor(card.cost)).toBe(0);
        expect(card.getPrintedNumberFor('-')).toBe('-');
        expect(card.translateXValue('-')).toBe(0);
        expect(card.translateXValue('X')).toBe('X');
        expect(card.getPrintedNumberFor(undefined)).toBe(0);
    });

    it('only exposes game locations while the card is in play', function(this: Fixture) {
        const card = this.makeCard({type_code: 'dude'});
        card.gamelocation = 'townsquare';
        expect(card.gamelocation).toBe('');
        card.location = 'play area';
        expect(card.gamelocation).toBe('townsquare');
        card.type_code = 'deed';
        expect(card.gamelocation).toBe(card.uuid);
    });

    it('removes depleted tokens and marks changes for effect recalculation', function(this: Fixture) {
        const card = this.makeCard({});
        card.modifyGhostRock(3);
        expect(card.ghostrock).toBe(3);
        expect(card.isDirty).toBe(true);
        card.clearDirty();
        expect(card.isDirty).toBe(false);
        card.modifyGhostRock(-5);
        expect(card.ghostrock).toBe(0);
        expect(Object.keys(card.tokens)).toEqual([]);
    });
});
