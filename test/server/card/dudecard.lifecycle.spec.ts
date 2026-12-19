import {player as playerFixture, spiedGame} from '../../helpers/fixtures.js';
import {defined} from '../../helpers/assertions.js';
import OutfitCard = require('../../../server/game/outfitcard.js');
import {GameLocation, TownSquare} from '../../../server/game/gamelocation.js';
import type Player from '../../../server/game/player.js';
import type Game from '../../../server/game/game.js';
import type {EngineCardData} from '../../../server/game/types/physicalCards.js';
interface Fixture {
    game: Game;
    owner: Player;
    makeDude(data?: EngineCardData): DudeCard
}
import DudeCard = require('../../../server/game/dudecard.js');
import SpellCard = require('../../../server/game/spellcard.js');

describe('Dude card migration regressions', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = spiedGame(['on', 'removeListener', 'raiseEvent']);
        this.owner = playerFixture(this.game);
        this.owner.outfit = new OutfitCard(this.owner, {type_code: 'outfit'});
        this.owner.outfit.uuid = 'home';
        this.makeDude = (data: EngineCardData = {}) => new DudeCard(this.owner, Object.assign({type_code: 'dude'}, data));
    });

    it('preserves missing grit and missing skills', function(this: Fixture) {
        const dude = this.makeDude();
        expect(Number.isNaN(dude.getGrit())).toBe(true);
        expect(dude.getSkillRating('blessed')).toBeUndefined();
        expect(dude.getSkillCheckBonus('blessed')).toBe(0);
    });

    it('supports a zero-rated spellcaster and an attached spell', function(this: Fixture) {
        const dude = this.makeDude({keywords: 'Huckster 0'});
        const spell = new SpellCard(this.owner, {type_code: 'spell', keywords: 'Hex 6'});
        spell.parent = dude;
        expect(dude.getSkillRating('huckster')).toBe(0);
        expect(dude.canPerformSkillOn(spell)).toBe(true);
        expect(dude.canCastSpell(spell)).toBe(true);
        spell.parent = undefined;
        expect(dude.canCastSpell(spell)).toBe(false);
    });

    it('retains stud precedence and restores the printed shooter', function(this: Fixture) {
        const dude = this.makeDude({shooter: 'Draw'});
        const source = {};
        dude.addStudEffect(source, 'Stud');
        expect(dude.isStud()).toBe(true);
        dude.removeStudEffect(source);
        expect(dude.isDraw()).toBe(true);
    });

    it('retains shared shooter references in a snapshot', function(this: Fixture) {
        const dude = this.makeDude({upkeep: 2, shooter: 'Stud'});
        dude.currentUpkeep = 3;
        const clone = dude.createSnapshot();
        expect(clone).toEqual(jasmine.any(DudeCard));
        expect(clone.currentUpkeep).toBe(3);
        expect(clone.studReferenceArray).toBe(dude.studReferenceArray);
        expect(clone.attachments).not.toBe(dude.attachments);
    });

    it('caps bounty changes and emits the actual change', function(this: Fixture) {
        const dude = this.makeDude();
        dude.increaseBounty(4, 3);
        expect(dude.bounty).toBe(3);
        expect(this.game.raiseEvent).toHaveBeenCalledWith('onCardBountyChanged', {card: dude, amount: 3});
        dude.decreaseBounty(4, 1);
        expect(dude.bounty).toBe(1);
        expect(this.game.raiseEvent).toHaveBeenCalledWith('onCardBountyChanged', {card: dude, amount: -2});
    });

    it('distinguishes home-to-square movement from returning home', function(this: Fixture) {
        const dude = this.makeDude();
        const home = new GameLocation(this.game, defined(this.owner.outfit), null, 0);
        const square = new TownSquare(this.game);
        spyOn(home, 'isAdjacent').and.returnValue(true);
        spyOn(square, 'isAdjacent').and.returnValue(true);
        expect(dude.requirementsToMove(home, square)).toEqual({canMove: true, needToBoot: false});
        expect(dude.requirementsToMove(square, home)).toEqual({canMove: true, needToBoot: true});
        dude.booted = true;
        expect(dude.requirementsToMove(home, square)).toEqual({canMove: false});
    });
});
